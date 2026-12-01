import { getMetadataArgsStorage, type QueryRunner } from 'typeorm';
import { vi } from 'vitest';
import { Appointment } from './entities/appointment.entity.js';
import { Availability } from './entities/availability.entity.js';
import { Notification } from './entities/notification.entity.js';
import { InitialSchema1796163959600 } from './migrations/1796163959600-InitialSchema.js';

describe('database schema metadata', () => {
  it('derives an appointment doctor from its availability', () => {
    const metadata = getMetadataArgsStorage();
    const appointmentColumns = metadata.columns
      .filter((column) => column.target === Appointment)
      .map((column) => column.propertyName);
    const appointmentRelations = metadata.relations
      .filter((relation) => relation.target === Appointment)
      .map((relation) => relation.propertyName);
    const availabilityRelations = metadata.relations
      .filter((relation) => relation.target === Availability)
      .map((relation) => relation.propertyName);
    const activeAvailabilityColumn = metadata.columns.find(
      (column) =>
        column.target === Appointment &&
        column.propertyName === 'activeAvailabilityId',
    );
    const activeAvailabilityIndex = metadata.indices.find(
      (index) =>
        index.target === Appointment &&
        index.name === 'uq_appointments_active_availability',
    );

    expect(appointmentColumns).not.toContain('doctorId');
    expect(appointmentRelations).toContain('availability');
    expect(availabilityRelations).toContain('doctor');
    expect(activeAvailabilityColumn?.options).toMatchObject({
      generatedType: 'STORED',
      insert: false,
      update: false,
    });
    expect(activeAvailabilityIndex?.unique).toBe(true);
  });

  it('defines notification retry metadata and a due-notification index', () => {
    const metadata = getMetadataArgsStorage();
    const notificationColumns = metadata.columns.filter(
      (column) => column.target === Notification,
    );
    const attemptCount = notificationColumns.find(
      (column) => column.propertyName === 'attemptCount',
    );
    const lastError = notificationColumns.find(
      (column) => column.propertyName === 'lastError',
    );
    const nextAttemptAt = notificationColumns.find(
      (column) => column.propertyName === 'nextAttemptAt',
    );
    const retryIndex = metadata.indices.find(
      (index) =>
        index.target === Notification &&
        index.name === 'idx_notifications_status_next_attempt',
    );

    expect(attemptCount?.options).toMatchObject({
      type: 'int',
      unsigned: true,
      default: 0,
    });
    expect(lastError?.options).toMatchObject({
      type: 'varchar',
      length: 1024,
      nullable: true,
    });
    expect(nextAttemptAt?.options).toMatchObject({
      type: 'datetime',
      precision: 6,
      nullable: true,
    });
    expect(retryIndex?.columns).toEqual(['status', 'nextAttemptAt']);
  });

  it('matches the migration to appointment and notification entity constraints', async () => {
    const statements: string[] = [];
    const queryRunner = {
      query: vi.fn(async (query: string) => {
        statements.push(query);
        return [];
      }),
    } as QueryRunner;

    await new InitialSchema1796163959600().up(queryRunner);

    const appointmentTable = statements.find((query) =>
      query.includes('CREATE TABLE `appointments`'),
    );
    const notificationTable = statements.find((query) =>
      query.includes('CREATE TABLE `notifications`'),
    );

    expect(appointmentTable).toContain(
      'FOREIGN KEY (`availabilityId`) REFERENCES `availabilities` (`id`)',
    );
    expect(appointmentTable).not.toContain('`doctorId`');
    expect(appointmentTable).toContain('GENERATED ALWAYS AS (');
    expect(appointmentTable).toContain(
      'UNIQUE KEY `uq_appointments_active_availability` (`activeAvailabilityId`)',
    );
    expect(notificationTable).toContain(
      '`attemptCount` int unsigned NOT NULL DEFAULT 0',
    );
    expect(notificationTable).toContain('`lastError` varchar(1024) NULL');
    expect(notificationTable).toContain('`nextAttemptAt` datetime(6) NULL');
    expect(notificationTable).toContain(
      'KEY `idx_notifications_status_next_attempt` (`status`, `nextAttemptAt`)',
    );
  });
});
