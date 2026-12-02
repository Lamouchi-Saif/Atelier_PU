import { DataSource } from 'typeorm';
import { Doctor } from '../database/entities/doctor.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { DoctorSearchDto } from './dto/doctor-search.dto.js';
import { DoctorsService } from './doctors.service.js';

describe('DoctorsService', () => {
  it('filters to active doctor accounts and only returns public profile fields', async () => {
    const doctor = {
      id: 5,
      specialty: 'Family Medicine',
      user: {
        id: 42,
        firstName: 'Dev',
        lastName: 'Doctor',
        email: 'private@example.test',
        passwordHash: 'never-return',
      },
    } as Doctor;
    const queryBuilder = {
      innerJoin: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[doctor], 1]),
    };
    const repository = {
      createQueryBuilder: vi.fn(() => queryBuilder),
    };
    const dataSource = {
      getRepository: vi.fn(() => repository),
    } as DataSource;
    const service = new DoctorsService(dataSource);

    const response = await service.list({
      specialty: 'Family',
      page: 1,
      limit: 20,
    } satisfies DoctorSearchDto);

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'user.isActive = :isActive',
      { isActive: true },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'user.role = :doctorRole',
      { doctorRole: UserRole.DOCTOR },
    );
    expect(response).toEqual({
      items: [
        {
          id: doctor.id,
          firstName: doctor.user.firstName,
          lastName: doctor.user.lastName,
          specialty: doctor.specialty,
        },
      ],
      page: 1,
      limit: 20,
      total: 1,
    });
    expect(response.items[0]).not.toHaveProperty('email');
    expect(response.items[0]).not.toHaveProperty('passwordHash');
  });
});
