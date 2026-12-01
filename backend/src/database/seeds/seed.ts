import 'dotenv/config';
import { hash } from 'bcryptjs';
import { AppDataSource } from '../data-source.js';
import { Availability } from '../entities/availability.entity.js';
import { Doctor } from '../entities/doctor.entity.js';
import { Patient } from '../entities/patient.entity.js';
import { User } from '../entities/user.entity.js';
import { UserRole } from '../entities/user-role.enum.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Development seed data cannot be run in production');
}

const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword || seedPassword.length < 12) {
  throw new Error('SEED_PASSWORD must contain at least 12 characters');
}

const passwordHash = await hash(seedPassword, 12);

await AppDataSource.initialize();
try {
  await AppDataSource.transaction(async (manager) => {
    const userRepository = manager.getRepository(User);
    const patientRepository = manager.getRepository(Patient);
    const doctorRepository = manager.getRepository(Doctor);
    const availabilityRepository = manager.getRepository(Availability);

    const findOrCreateUser = async (
      userData: Pick<User, 'firstName' | 'lastName' | 'email' | 'role'>,
    ): Promise<User> => {
      const existing = await userRepository.findOneBy({
        email: userData.email,
      });
      if (existing) {
        return existing;
      }

      return userRepository.save(
        userRepository.create({
          ...userData,
          passwordHash,
          isActive: true,
        }),
      );
    };

    await findOrCreateUser({
      firstName: 'Development',
      lastName: 'Administrator',
      email: 'admin@example.test',
      role: UserRole.ADMIN,
    });
    const patientUser = await findOrCreateUser({
      firstName: 'Development',
      lastName: 'Patient',
      email: 'patient@example.test',
      role: UserRole.PATIENT,
    });
    const doctorUser = await findOrCreateUser({
      firstName: 'Development',
      lastName: 'Doctor',
      email: 'doctor@example.test',
      role: UserRole.DOCTOR,
    });

    if (!(await patientRepository.findOneBy({ userId: patientUser.id }))) {
      await patientRepository.save(
        patientRepository.create({
          userId: patientUser.id,
          user: patientUser,
          phone: '+10000000000',
        }),
      );
    }

    let doctor = await doctorRepository.findOneBy({
      userId: doctorUser.id,
    });
    if (!doctor) {
      doctor = await doctorRepository.save(
        doctorRepository.create({
          userId: doctorUser.id,
          user: doctorUser,
          specialty: 'Family Medicine',
        }),
      );
    }

    const startDateTime = new Date('2030-01-15T09:00:00.000Z');
    const endDateTime = new Date('2030-01-15T09:30:00.000Z');
    const existingAvailability = await availabilityRepository.findOneBy({
      doctorId: doctor.id,
      startDateTime,
      endDateTime,
    });

    if (!existingAvailability) {
      await availabilityRepository.save(
        availabilityRepository.create({
          doctorId: doctor.id,
          doctor,
          startDateTime,
          endDateTime,
        }),
      );
    }
  });
} finally {
  await AppDataSource.destroy();
}

console.info('Development seed data created or already present.');
