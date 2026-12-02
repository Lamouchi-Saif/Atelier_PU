import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { DataSource } from 'typeorm';
import type { EntityManager, SelectQueryBuilder } from 'typeorm';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Appointment } from '../database/entities/appointment.entity.js';
import { AppointmentStatus } from '../database/entities/appointment-status.enum.js';
import { Availability } from '../database/entities/availability.entity.js';
import { AvailabilityStatus } from '../database/entities/availability-status.enum.js';
import { Doctor } from '../database/entities/doctor.entity.js';
import { Notification } from '../database/entities/notification.entity.js';
import { NotificationStatus } from '../database/entities/notification-status.enum.js';
import { NotificationType } from '../database/entities/notification-type.enum.js';
import { Patient } from '../database/entities/patient.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { AppointmentSearchDto } from './dto/appointment-search.dto.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';

const CANCELLATION_NOTICE_MS = 24 * 60 * 60 * 1000;

export interface AppointmentResponse {
  id: number;
  status: AppointmentStatus;
  createdAt: Date;
  updatedAt: Date;
  availabilityId: number;
  startDateTime: Date;
  endDateTime: Date;
  doctor: {
    id: number;
    firstName: string;
    lastName: string;
    specialty: string;
  };
  patient?: {
    id: number;
    firstName: string;
    lastName: string;
  };
}

@Injectable()
export class AppointmentsService {
  constructor(private readonly dataSource: DataSource) {}

  async create(user: AuthenticatedUser, dto: CreateAppointmentDto) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const patient = await manager
          .getRepository(Patient)
          .findOneBy({ userId: user.id });
        if (!patient) {
          throw new NotFoundException('Patient profile not found');
        }

        const availability = await manager
          .getRepository(Availability)
          .findOne({
            where: { id: dto.availabilityId },
            lock: { mode: 'pessimistic_write' },
          });
        if (!availability) {
          throw new NotFoundException('Availability not found');
        }
        if (availability.status !== AvailabilityStatus.AVAILABLE) {
          throw new ConflictException('Availability is no longer bookable');
        }
        if (availability.startDateTime.getTime() <= Date.now()) {
          throw new ConflictException('Availability has already started');
        }

        const doctor = await manager
          .getRepository(Doctor)
          .createQueryBuilder('doctor')
          .innerJoin('doctor.user', 'user')
          .select([
            'doctor.id',
            'doctor.userId',
            'doctor.specialty',
            'user.id',
            'user.firstName',
            'user.lastName',
            'user.role',
            'user.isActive',
          ])
          .where('doctor.id = :doctorId', {
            doctorId: availability.doctorId,
          })
          .getOne();
        if (
          !doctor ||
          !doctor.user.isActive ||
          doctor.user.role !== UserRole.DOCTOR
        ) {
          throw new ConflictException('Doctor is unavailable');
        }

        const appointmentRepository = manager.getRepository(Appointment);
        const appointment = await appointmentRepository.save(
          appointmentRepository.create({
            patientId: patient.id,
            availabilityId: availability.id,
            status: AppointmentStatus.CONFIRMED,
          }),
        );

        availability.status = AvailabilityStatus.BOOKED;
        await manager.getRepository(Availability).save(availability);

        await this.createNotifications(manager, appointment.id, [
          {
            userId: user.id,
            type: NotificationType.BOOKING_CONFIRMED,
            message: 'Your appointment booking is confirmed.',
          },
          {
            userId: doctor.userId,
            type: NotificationType.BOOKING_CONFIRMED,
            message: 'A patient has booked one of your available slots.',
          },
        ]);

        return this.toResponse(appointment, availability, doctor);
      });
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Availability has already been booked');
      }
      throw error;
    }
  }

  async cancel(user: AuthenticatedUser, appointmentId: number) {
    return this.dataSource.transaction(async (manager) => {
      const patient = await manager
        .getRepository(Patient)
        .findOneBy({ userId: user.id });
      if (!patient) {
        throw new NotFoundException('Patient profile not found');
      }

      const appointmentRepository = manager.getRepository(Appointment);
      const appointment = await appointmentRepository.findOne({
        where: { id: appointmentId, patientId: patient.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!appointment) {
        throw new NotFoundException('Appointment not found');
      }
      if (appointment.status !== AppointmentStatus.CONFIRMED) {
        throw new ConflictException('Appointment is not confirmed');
      }

      const availabilityRepository = manager.getRepository(Availability);
      const availability = await availabilityRepository.findOne({
        where: { id: appointment.availabilityId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!availability) {
        throw new ConflictException('Appointment availability is unavailable');
      }
      if (
        availability.startDateTime.getTime() - Date.now() <
        CANCELLATION_NOTICE_MS
      ) {
        throw new ConflictException(
          'Appointments must be cancelled at least 24 hours before they start',
        );
      }
      if (availability.status !== AvailabilityStatus.BOOKED) {
        throw new ConflictException('Appointment availability is not booked');
      }

      const doctor = await manager
        .getRepository(Doctor)
        .createQueryBuilder('doctor')
        .innerJoin('doctor.user', 'user')
        .select([
          'doctor.id',
          'doctor.userId',
          'doctor.specialty',
          'user.id',
          'user.firstName',
          'user.lastName',
        ])
        .where('doctor.id = :doctorId', {
          doctorId: availability.doctorId,
        })
        .getOne();
      if (!doctor) {
        throw new ConflictException('Appointment doctor is unavailable');
      }

      appointment.status = AppointmentStatus.CANCELLED;
      const cancelledAppointment = await appointmentRepository.save(appointment);
      availability.status = AvailabilityStatus.AVAILABLE;
      await availabilityRepository.save(availability);

      await this.createNotifications(manager, appointment.id, [
        {
          userId: user.id,
          type: NotificationType.APPOINTMENT_CANCELLED,
          message: 'Your appointment has been cancelled.',
        },
        {
          userId: doctor.userId,
          type: NotificationType.APPOINTMENT_CANCELLED,
          message: 'A patient has cancelled an appointment.',
        },
      ]);

      return this.toResponse(cancelledAppointment, availability, doctor);
    });
  }

  async listForUser(
    user: AuthenticatedUser,
    query: AppointmentSearchDto,
  ) {
    const appointmentQuery = this.createSafeQuery(
      this.dataSource.getRepository(Appointment).createQueryBuilder('appointment'),
    );
    let includePatient = false;

    if (user.role === UserRole.PATIENT) {
      appointmentQuery.where('patient.userId = :userId', { userId: user.id });
    } else if (user.role === UserRole.DOCTOR) {
      appointmentQuery.where('doctor.userId = :userId', { userId: user.id });
      includePatient = true;
    } else {
      throw new ForbiddenException('Role cannot list personal appointments');
    }
    if (query.status) {
      appointmentQuery.andWhere('appointment.status = :status', {
        status: query.status,
      });
    }

    const [appointments, total] = await this.paginate(appointmentQuery, query);
    return {
      items: appointments.map((appointment) =>
        this.toResponse(
          appointment,
          appointment.availability,
          appointment.availability.doctor,
          includePatient ? appointment.patient : undefined,
        ),
      ),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getForUser(user: AuthenticatedUser, appointmentId: number) {
    const appointmentQuery = this.createSafeQuery(
      this.dataSource.getRepository(Appointment).createQueryBuilder('appointment'),
    ).where('appointment.id = :appointmentId', { appointmentId });

    if (user.role === UserRole.PATIENT) {
      appointmentQuery.andWhere('patient.userId = :userId', {
        userId: user.id,
      });
    } else if (user.role === UserRole.DOCTOR) {
      appointmentQuery.andWhere('doctor.userId = :userId', {
        userId: user.id,
      });
    } else if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Role cannot view appointments');
    }

    const appointment = await appointmentQuery.getOne();
    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return this.toResponse(
      appointment,
      appointment.availability,
      appointment.availability.doctor,
      user.role === UserRole.DOCTOR || user.role === UserRole.ADMIN
        ? appointment.patient
        : undefined,
    );
  }

  private createSafeQuery(
    query: SelectQueryBuilder<Appointment>,
  ): SelectQueryBuilder<Appointment> {
    return query
      .innerJoin('appointment.patient', 'patient')
      .innerJoin('patient.user', 'patientUser')
      .innerJoin('appointment.availability', 'availability')
      .innerJoin('availability.doctor', 'doctor')
      .innerJoin('doctor.user', 'doctorUser')
      .select([
        'appointment.id',
        'appointment.status',
        'appointment.createdAt',
        'appointment.updatedAt',
        'appointment.patientId',
        'appointment.availabilityId',
        'patient.id',
        'patientUser.id',
        'patientUser.firstName',
        'patientUser.lastName',
        'availability.id',
        'availability.doctorId',
        'availability.startDateTime',
        'availability.endDateTime',
        'availability.status',
        'doctor.id',
        'doctor.userId',
        'doctor.specialty',
        'doctorUser.id',
        'doctorUser.firstName',
        'doctorUser.lastName',
      ]);
  }

  private async paginate(
    query: SelectQueryBuilder<Appointment>,
    pagination: Pick<AppointmentSearchDto, 'page' | 'limit'>,
  ): Promise<[Appointment[], number]> {
    return query
      .orderBy('availability.startDateTime', 'DESC')
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit)
      .getManyAndCount();
  }

  private async createNotifications(
    manager: EntityManager,
    appointmentId: number,
    notifications: Array<{
      userId: number;
      type: NotificationType;
      message: string;
    }>,
  ): Promise<void> {
    const repository = manager.getRepository(Notification);
    await repository.save(
      notifications.map((notification) =>
        repository.create({
          appointmentId,
          recipientUserId: notification.userId,
          type: notification.type,
          message: notification.message,
          status: NotificationStatus.PENDING,
        }),
      ),
    );
  }

  private toResponse(
    appointment: Appointment,
    availability: Availability,
    doctor: Doctor,
    patient?: Patient,
  ): AppointmentResponse {
    return {
      id: appointment.id,
      status: appointment.status,
      createdAt: appointment.createdAt,
      updatedAt: appointment.updatedAt,
      availabilityId: availability.id,
      startDateTime: availability.startDateTime,
      endDateTime: availability.endDateTime,
      doctor: {
        id: doctor.id,
        firstName: doctor.user.firstName,
        lastName: doctor.user.lastName,
        specialty: doctor.specialty,
      },
      ...(patient
        ? {
            patient: {
              id: patient.id,
              firstName: patient.user.firstName,
              lastName: patient.user.lastName,
            },
          }
        : {}),
    };
  }

  private isDuplicateKeyError(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }
    const driverError: unknown = error.driverError;
    return (
      typeof driverError === 'object' &&
      driverError !== null &&
      'code' in driverError &&
      driverError.code === 'ER_DUP_ENTRY'
    );
  }
}
