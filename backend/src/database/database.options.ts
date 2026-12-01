import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataSourceOptions } from 'typeorm';
import { Appointment } from './entities/appointment.entity.js';
import { Availability } from './entities/availability.entity.js';
import { Doctor } from './entities/doctor.entity.js';
import { Notification } from './entities/notification.entity.js';
import { Patient } from './entities/patient.entity.js';
import { User } from './entities/user.entity.js';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

function requiredValue(
  env: NodeJS.ProcessEnv,
  name: string,
  allowEmpty = false,
): string {
  const value = env[name];
  if (value === undefined || (!allowEmpty && value.trim() === '')) {
    throw new Error(`Missing required database setting: ${name}`);
  }
  return value;
}

export function readDatabaseConfig(
  env: NodeJS.ProcessEnv = process.env,
): DatabaseConfig {
  const portValue = requiredValue(env, 'DB_PORT');
  const port = Number(portValue);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }

  return {
    host: requiredValue(env, 'DB_HOST'),
    port,
    username: requiredValue(env, 'DB_USERNAME'),
    password: requiredValue(env, 'DB_PASSWORD', true),
    database: requiredValue(env, 'DB_DATABASE'),
  };
}

const migrationDirectory = join(
  dirname(fileURLToPath(import.meta.url)),
  'migrations',
);

export function createDatabaseOptions(
  config: DatabaseConfig,
): DataSourceOptions {
  return {
    type: 'mysql',
    host: config.host,
    port: config.port,
    username: config.username,
    password: config.password,
    database: config.database,
    charset: 'utf8mb4',
    timezone: 'Z',
    entities: [User, Patient, Doctor, Availability, Appointment, Notification],
    migrations: [join(migrationDirectory, '*.js')],
    migrationsRun: false,
    synchronize: false,
  };
}
