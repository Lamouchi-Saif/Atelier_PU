import { ConflictException, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, QueryFailedError } from 'typeorm';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Appointment } from '../database/entities/appointment.entity.js';
import { AppointmentStatus } from '../database/entities/appointment-status.enum.js';
import { Availability } from '../database/entities/availability.entity.js';
import { AvailabilityStatus } from '../database/entities/availability-status.enum.js';
import { Doctor } from '../database/entities/doctor.entity.js';
import { Notification } from '../database/entities/notification.entity.js';
import { NotificationType } from '../database/entities/notification-type.enum.js';
import { Patient } from '../database/entities/patient.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { AppointmentsService } from './appointments.service.js';

describe('AppointmentsService', () => {
  const patientUser: AuthenticatedUser = {
    id: 7,
    firstName: 'Test',
    lastName: 'Patient',
    email: 'patient@example.test',
    role: UserRole.PATIENT,
  };
  const patient = { id: 3, userId: patientUser.id };
  const doctor = {
    id: 5,
    userId: 12,
    specialty: 'Family Medicine',
    user: {
      id: 12,
      firstName: 'Test',
      lastName: 'Doctor',
      role: UserRole.DOCTOR,
      isActive: true,
    },
  };
  const availability = {
    id: 19,
    doctorId: doctor.id,
    startDateTime: new Date(Date.now() + 26 * 60 * 60 * 1000),
    endDateTime: new Date(Date.now() + 26.5 * 60 * 60 * 1000),
    status: AvailabilityStatus.AVAILABLE,
  };

  const patientRepository = {
    findOneBy: vi.fn(),
  };
  const availabilityRepository = {
    findOne: vi.fn(),
    save: vi.fn(),
  };
  let currentAvailabilityStatus = AvailabilityStatus.AVAILABLE;
  const appointmentRepository = {
    create: vi.fn((value) => value),
    save: vi.fn(),
    findOne: vi.fn(),
  };
  const notificationRepository = {
    create: vi.fn((value) => value),
    save: vi.fn(),
  };
  const doctorRepository = {
    createQueryBuilder: vi.fn(),
  };
  const doctorQuery = {
    innerJoin: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn(),
  };
  const manager = {
    getRepository: vi.fn((entity: unknown) => {
      if (entity === Patient) {
        return patientRepository;
      }
      if (entity === Availability) {
        return availabilityRepository;
      }
      if (entity === Appointment) {
        return appointmentRepository;
      }
      if (entity === Doctor) {
        return doctorRepository;
      }
      if (entity === Notification) {
        return notificationRepository;
      }
      throw new Error('Unexpected repository requested by the test');
    }),
  } as unknown as EntityManager;
  const dataSource = {
    transaction: vi.fn(
      async (work: (entityManager: EntityManager) => Promise<unknown>) =>
        work(manager),
    ),
  } as DataSource;
  const service = new AppointmentsService(dataSource);

  beforeEach(() => {
    vi.clearAllMocks();
    currentAvailabilityStatus = AvailabilityStatus.AVAILABLE;
    patientRepository.findOneBy.mockResolvedValue(patient);
    availabilityRepository.findOne.mockImplementation(async () => ({
      id: availability.id,
      doctorId: availability.doctorId,
      startDateTime: availability.startDateTime,
      endDateTime: availability.endDateTime,
      status: currentAvailabilityStatus,
    }));
    availabilityRepository.save.mockImplementation(async (value) => {
      currentAvailabilityStatus = value.status;
      return value;
    });
    appointmentRepository.create.mockImplementation((value) => value);
    appointmentRepository.save.mockImplementation(async (value) => ({
      id: value.id ?? 28,
      createdAt: value.createdAt ?? new Date(),
      updatedAt: value.updatedAt ?? new Date(),
      ...value,
    }));
    appointmentRepository.findOne.mockResolvedValue({
      id: 28,
      patientId: patient.id,
      availabilityId: availability.id,
      status: AppointmentStatus.CONFIRMED,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    notificationRepository.create.mockImplementation((value) => value);
    notificationRepository.save.mockImplementation(async (values) => values);
    doctorQuery.getOne.mockResolvedValue(doctor);
    doctorRepository.createQueryBuilder.mockReturnValue(doctorQuery);
  });

  it('books an available future slot and persists patient and doctor notifications', async () => {
    const response = await service.create(patientUser, {
      availabilityId: availability.id,
    });

    expect(availabilityRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: availability.id },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(availabilityRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: AvailabilityStatus.BOOKED }),
    );
    expect(response.status).toBe(AppointmentStatus.CONFIRMED);
    expect(response).not.toHaveProperty('patient');
    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: patientUser.id,
          type: NotificationType.BOOKING_CONFIRMED,
        }),
        expect.objectContaining({
          recipientUserId: doctor.userId,
          type: NotificationType.BOOKING_CONFIRMED,
        }),
      ]),
    );
  });

  it('rejects a slot already marked as booked', async () => {
    availabilityRepository.findOne.mockResolvedValue({
      id: availability.id,
      doctorId: availability.doctorId,
      startDateTime: availability.startDateTime,
      endDateTime: availability.endDateTime,
      status: AvailabilityStatus.BOOKED,
    });

    await expect(
      service.create(patientUser, { availabilityId: availability.id }),
    ).rejects.toThrow(ConflictException);
    expect(appointmentRepository.save).not.toHaveBeenCalled();
    expect(notificationRepository.save).not.toHaveBeenCalled();
  });

  it('maps the database unique-key booking conflict to a controlled conflict response', async () => {
    const duplicateKeyError = new QueryFailedError(
      'INSERT INTO appointments',
      [],
      { code: 'ER_DUP_ENTRY' },
    );
    appointmentRepository.save.mockRejectedValue(duplicateKeyError);

    await expect(
      service.create(patientUser, { availabilityId: availability.id }),
    ).rejects.toThrow(ConflictException);
    expect(availabilityRepository.save).not.toHaveBeenCalled();
    expect(notificationRepository.save).not.toHaveBeenCalled();
  });

  it('propagates notification persistence failures instead of returning a successful booking', async () => {
    const persistenceError = new Error('Notification persistence failed');
    notificationRepository.save.mockRejectedValue(persistenceError);

    await expect(
      service.create(patientUser, { availabilityId: availability.id }),
    ).rejects.toBe(persistenceError);
    expect(appointmentRepository.save).toHaveBeenCalledOnce();
  });

  it('rejects cancellation inside the 24-hour notice period', async () => {
    availabilityRepository.findOne.mockResolvedValue({
      id: availability.id,
      doctorId: availability.doctorId,
      startDateTime: new Date(Date.now() + 23 * 60 * 60 * 1000),
      endDateTime: availability.endDateTime,
      status: AvailabilityStatus.BOOKED,
    });

    await expect(
      service.cancel(patientUser, 28),
    ).rejects.toThrow(ConflictException);
    expect(appointmentRepository.save).not.toHaveBeenCalled();
    expect(notificationRepository.save).not.toHaveBeenCalled();
  });

  it('cancels the patient’s own eligible appointment, frees the slot, and notifies both users', async () => {
    availabilityRepository.findOne.mockResolvedValue({
      id: availability.id,
      doctorId: availability.doctorId,
      startDateTime: availability.startDateTime,
      endDateTime: availability.endDateTime,
      status: AvailabilityStatus.BOOKED,
    });

    const response = await service.cancel(patientUser, 28);

    expect(appointmentRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 28, patientId: patient.id },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(appointmentRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: AppointmentStatus.CANCELLED }),
    );
    expect(availabilityRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: AvailabilityStatus.AVAILABLE }),
    );
    expect(response.status).toBe(AppointmentStatus.CANCELLED);
    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: patientUser.id,
          type: NotificationType.APPOINTMENT_CANCELLED,
        }),
        expect.objectContaining({
          recipientUserId: doctor.userId,
          type: NotificationType.APPOINTMENT_CANCELLED,
        }),
      ]),
    );
  });

  it('allows the same slot to be booked again after cancellation', async () => {
    const firstBooking = await service.create(patientUser, {
      availabilityId: availability.id,
    });
    const cancellation = await service.cancel(patientUser, firstBooking.id);
    const secondBooking = await service.create(patientUser, {
      availabilityId: availability.id,
    });

    expect(cancellation.status).toBe(AppointmentStatus.CANCELLED);
    expect(secondBooking.status).toBe(AppointmentStatus.CONFIRMED);
    expect(availabilityRepository.save.mock.calls.map(([slot]) => slot.status))
      .toEqual([
        AvailabilityStatus.BOOKED,
        AvailabilityStatus.AVAILABLE,
        AvailabilityStatus.BOOKED,
      ]);
  });

  it('does not reveal or cancel appointments owned by another patient', async () => {
    appointmentRepository.findOne.mockResolvedValue(null);

    await expect(
      service.cancel(patientUser, 28),
    ).rejects.toThrow(NotFoundException);
    expect(availabilityRepository.save).not.toHaveBeenCalled();
    expect(notificationRepository.save).not.toHaveBeenCalled();
  });
});
