import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Availability } from '../database/entities/availability.entity.js';
import { AvailabilityStatus } from '../database/entities/availability-status.enum.js';
import { Doctor } from '../database/entities/doctor.entity.js';
import { AvailabilityService } from './availability.service.js';

describe('AvailabilityService', () => {
  const doctor = { id: 5, userId: 42 } as Doctor;
  const savedAvailability = {
    id: 13,
    doctorId: doctor.id,
    status: AvailabilityStatus.AVAILABLE,
  } as Availability;

  const doctorRepository = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
  };
  const availabilityRepository = {
    create: vi.fn((value) => value),
    findOne: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  };
  const appointmentRepository = {
    findOneBy: vi.fn(),
  };
  const overlapQuery = {
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    getOne: vi.fn(),
  };
  const manager = {
    getRepository: vi.fn((entity: unknown) => {
      if (entity === Doctor) {
        return doctorRepository;
      }
      if (entity === Availability) {
        return availabilityRepository;
      }
      return appointmentRepository;
    }),
    createQueryBuilder: vi.fn(() => overlapQuery),
  } as unknown as EntityManager;
  const dataSource = {
    transaction: vi.fn(
      async (work: (entityManager: EntityManager) => Promise<unknown>) =>
        work(manager),
    ),
  } as DataSource;
  const service = new AvailabilityService(dataSource);

  beforeEach(() => {
    vi.clearAllMocks();
    doctorRepository.findOne.mockResolvedValue(doctor);
    availabilityRepository.create.mockImplementation((value) => value);
    availabilityRepository.findOne.mockResolvedValue(savedAvailability);
    availabilityRepository.save.mockImplementation(async (value) => ({
      id: savedAvailability.id,
      ...value,
    }));
    availabilityRepository.remove.mockResolvedValue(undefined);
    appointmentRepository.findOneBy.mockResolvedValue(null);
    overlapQuery.getOne.mockResolvedValue(null);
  });

  function futureInterval() {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    return { startDateTime: start.toISOString(), endDateTime: end.toISOString() };
  }

  it('creates future availability while locking the owning doctor and checking overlaps', async () => {
    const interval = futureInterval();

    await expect(service.create(doctor.userId, interval)).resolves.toMatchObject({
      doctorId: doctor.id,
      status: AvailabilityStatus.AVAILABLE,
    });

    expect(doctorRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: doctor.userId } }),
    );
    expect(overlapQuery.getOne).toHaveBeenCalledOnce();
    expect(availabilityRepository.save).toHaveBeenCalledOnce();
  });

  it('rejects overlapping intervals without saving', async () => {
    overlapQuery.getOne.mockResolvedValue({ id: 99 });

    await expect(
      service.create(doctor.userId, futureInterval()),
    ).rejects.toThrow(ConflictException);
    expect(availabilityRepository.save).not.toHaveBeenCalled();
  });

  it('rejects intervals that do not start in the future before opening a transaction', async () => {
    await expect(
      service.create(doctor.userId, {
        startDateTime: '2020-01-01T10:00:00Z',
        endDateTime: '2020-01-01T10:30:00Z',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(dataSource.transaction.mock.calls).toHaveLength(0);
  });

  it("does not let a doctor update another doctor's slot", async () => {
    availabilityRepository.findOne.mockResolvedValue(null);

    await expect(
      service.update(doctor.userId, 14, {
        startDateTime: futureInterval().startDateTime,
      }),
    ).rejects.toThrow(NotFoundException);
    expect(availabilityRepository.save).not.toHaveBeenCalled();
  });

  it('does not alter availability linked to appointment history', async () => {
    appointmentRepository.findOneBy.mockResolvedValue({ id: 3 });

    await expect(
      service.update(doctor.userId, savedAvailability.id, {
        endDateTime: futureInterval().endDateTime,
      }),
    ).rejects.toThrow(ConflictException);
    expect(availabilityRepository.save).not.toHaveBeenCalled();
  });

  it('keeps availability referenced by appointment history', async () => {
    appointmentRepository.findOneBy.mockResolvedValue({ id: 3 });

    await expect(
      service.remove(doctor.userId, savedAvailability.id),
    ).rejects.toThrow(ConflictException);
    expect(availabilityRepository.remove).not.toHaveBeenCalled();
  });
});
