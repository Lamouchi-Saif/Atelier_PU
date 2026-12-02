import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Doctor } from '../database/entities/doctor.entity.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { DoctorSearchDto } from './dto/doctor-search.dto.js';

@Injectable()
export class DoctorsService {
  constructor(private readonly dataSource: DataSource) {}

  async list(query: DoctorSearchDto) {
    const doctorQuery = this.dataSource
      .getRepository(Doctor)
      .createQueryBuilder('doctor')
      .innerJoin('doctor.user', 'user')
      .select([
        'doctor.id',
        'doctor.specialty',
        'user.id',
        'user.firstName',
        'user.lastName',
      ])
      .where('user.isActive = :isActive', { isActive: true })
      .andWhere('user.role = :doctorRole', { doctorRole: UserRole.DOCTOR })
      .orderBy('user.lastName', 'ASC')
      .addOrderBy('user.firstName', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    if (query.specialty) {
      doctorQuery.andWhere('doctor.specialty LIKE :specialty', {
        specialty: `%${query.specialty}%`,
      });
    }

    const [doctors, total] = await doctorQuery.getManyAndCount();
    return {
      items: doctors.map((doctor) => this.toDoctorSummary(doctor)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getDoctor(id: number) {
    const doctor = await this.dataSource
      .getRepository(Doctor)
      .createQueryBuilder('doctor')
      .innerJoin('doctor.user', 'user')
      .select([
        'doctor.id',
        'doctor.specialty',
        'user.id',
        'user.firstName',
        'user.lastName',
      ])
      .where('doctor.id = :id', { id })
      .andWhere('user.isActive = :isActive', { isActive: true })
      .andWhere('user.role = :doctorRole', { doctorRole: UserRole.DOCTOR })
      .getOne();

    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    return this.toDoctorSummary(doctor);
  }

  private toDoctorSummary(doctor: Doctor) {
    return {
      id: doctor.id,
      firstName: doctor.user.firstName,
      lastName: doctor.user.lastName,
      specialty: doctor.specialty,
    };
  }
}
