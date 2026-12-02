import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager, SelectQueryBuilder } from 'typeorm';
import { Appointment } from '../database/entities/appointment.entity.js';
import { Availability } from '../database/entities/availability.entity.js';
import { AvailabilityStatus } from '../database/entities/availability-status.enum.js';
import { Doctor } from '../database/entities/doctor.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { CreateAvailabilityDto } from './dto/create-availability.dto.js';
import { AvailabilitySearchDto } from './dto/availability-search.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';

@Injectable()
export class AvailabilityService {
  constructor(private readonly dataSource: DataSource) {}

  async listAvailable(query: AvailabilitySearchDto) {
    const { from, to } = this.readWindow(query);
    const now = new Date();
    const availabilityQuery = this.dataSource
      .getRepository(Availability)
      .createQueryBuilder('availability')
      .innerJoin('availability.doctor', 'doctor')
      .innerJoin('doctor.user', 'user')
      .where('availability.status = :status', {
        status: AvailabilityStatus.AVAILABLE,
      })
      .andWhere('user.isActive = :isActive', { isActive: true })
      .andWhere('user.role = :doctorRole', { doctorRole: UserRole.DOCTOR })
      .andWhere('availability.startDateTime >= :from', {
        from: from && from > now ? from : now,
      });

    if (query.doctorId) {
      availabilityQuery.andWhere('availability.doctorId = :doctorId', {
        doctorId: query.doctorId,
      });
    }
    if (to) {
      availabilityQuery.andWhere('availability.startDateTime < :to', { to });
    }

    return this.paginate(availabilityQuery, query);
  }

  async listForDoctor(userId: number, query: AvailabilitySearchDto) {
    const doctor = await this.dataSource
      .getRepository(Doctor)
      .findOneBy({ userId });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }

    const { from, to } = this.readWindow(query);
    const availabilityQuery = this.dataSource
      .getRepository(Availability)
      .createQueryBuilder('availability')
      .where('availability.doctorId = :doctorId', { doctorId: doctor.id });

    if (from) {
      availabilityQuery.andWhere('availability.startDateTime >= :from', {
        from,
      });
    }
    if (to) {
      availabilityQuery.andWhere('availability.startDateTime < :to', { to });
    }

    return this.paginate(availabilityQuery, query);
  }

  async create(userId: number, dto: CreateAvailabilityDto) {
    const startDateTime = new Date(dto.startDateTime);
    const endDateTime = new Date(dto.endDateTime);
    this.assertValidInterval(startDateTime, endDateTime);

    return this.dataSource.transaction(async (manager) => {
      const doctor = await this.lockDoctor(manager, userId);
      this.assertValidInterval(startDateTime, endDateTime);
      await this.assertNoOverlap(
        manager,
        doctor.id,
        startDateTime,
        endDateTime,
      );

      const repository = manager.getRepository(Availability);
      const availability = repository.create({
        doctorId: doctor.id,
        startDateTime,
        endDateTime,
        status: AvailabilityStatus.AVAILABLE,
      });
      return repository.save(availability);
    });
  }

  async update(
    userId: number,
    availabilityId: number,
    dto: UpdateAvailabilityDto,
  ) {
    if (!dto.startDateTime && !dto.endDateTime) {
      throw new BadRequestException('Provide a start or end time to update');
    }

    return this.dataSource.transaction(async (manager) => {
      const doctor = await this.lockDoctor(manager, userId);
      const repository = manager.getRepository(Availability);
      const availability = await repository.findOne({
        where: { id: availabilityId, doctorId: doctor.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!availability) {
        throw new NotFoundException('Availability not found');
      }
      if (availability.status !== AvailabilityStatus.AVAILABLE) {
        throw new ConflictException('Only available slots can be updated');
      }

      const appointment = await manager
        .getRepository(Appointment)
        .findOneBy({ availabilityId });
      if (appointment) {
        throw new ConflictException(
          'Availability linked to appointment history cannot be updated',
        );
      }

      const startDateTime = dto.startDateTime
        ? new Date(dto.startDateTime)
        : availability.startDateTime;
      const endDateTime = dto.endDateTime
        ? new Date(dto.endDateTime)
        : availability.endDateTime;
      this.assertValidInterval(startDateTime, endDateTime);
      await this.assertNoOverlap(
        manager,
        doctor.id,
        startDateTime,
        endDateTime,
        availability.id,
      );

      availability.startDateTime = startDateTime;
      availability.endDateTime = endDateTime;
      return repository.save(availability);
    });
  }

  async remove(userId: number, availabilityId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const doctor = await this.lockDoctor(manager, userId);
      const availabilityRepository = manager.getRepository(Availability);
      const availability = await availabilityRepository.findOne({
        where: { id: availabilityId, doctorId: doctor.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!availability) {
        throw new NotFoundException('Availability not found');
      }
      if (availability.status !== AvailabilityStatus.AVAILABLE) {
        throw new ConflictException('Only available slots can be deleted');
      }

      const appointment = await manager
        .getRepository(Appointment)
        .findOneBy({ availabilityId });
      if (appointment) {
        throw new ConflictException(
          'Availability with appointment history cannot be deleted',
        );
      }

      await availabilityRepository.remove(availability);
    });
  }

  private async lockDoctor(manager: EntityManager, userId: number) {
    const doctor = await manager.getRepository(Doctor).findOne({
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }
    return doctor;
  }

  private async assertNoOverlap(
    manager: EntityManager,
    doctorId: number,
    startDateTime: Date,
    endDateTime: Date,
    excludeId?: number,
  ): Promise<void> {
    const query = manager
      .createQueryBuilder(Availability, 'availability')
      .where('availability.doctorId = :doctorId', { doctorId })
      .andWhere('availability.startDateTime < :endDateTime', {
        endDateTime,
      })
      .andWhere('availability.endDateTime > :startDateTime', {
        startDateTime,
      });

    if (excludeId !== undefined) {
      query.andWhere('availability.id != :excludeId', { excludeId });
    }

    if (await query.getOne()) {
      throw new ConflictException(
        'Availability overlaps an existing doctor time slot',
      );
    }
  }

  private assertValidInterval(startDateTime: Date, endDateTime: Date): void {
    const now = Date.now();
    if (
      Number.isNaN(startDateTime.getTime()) ||
      Number.isNaN(endDateTime.getTime()) ||
      startDateTime.getTime() <= now ||
      endDateTime.getTime() <= startDateTime.getTime()
    ) {
      throw new BadRequestException(
        'Availability must have a future start and end after its start',
      );
    }
  }

  private readWindow(query: AvailabilitySearchDto): {
    from?: Date;
    to?: Date;
  } {
    const from = query.from ? new Date(query.from) : undefined;
    const to = query.to ? new Date(query.to) : undefined;
    if (
      (from && !Number.isFinite(from.getTime())) ||
      (to && !Number.isFinite(to.getTime()))
    ) {
      throw new BadRequestException('The date window must contain valid dates');
    }
    if (from && to && from >= to) {
      throw new BadRequestException('The from date must be before the to date');
    }
    return { from, to };
  }

  private async paginate(
    query: SelectQueryBuilder<Availability>,
    pagination: Pick<AvailabilitySearchDto, 'page' | 'limit'>,
  ) {
    const [items, total] = await query
      .orderBy('availability.startDateTime', 'ASC')
      .skip((pagination.page - 1) * pagination.limit)
      .take(pagination.limit)
      .getManyAndCount();

    return {
      items,
      page: pagination.page,
      limit: pagination.limit,
      total,
    };
  }
}
