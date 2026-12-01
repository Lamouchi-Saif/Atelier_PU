import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796163959600 implements MigrationInterface {
  name = 'InitialSchema1796163959600';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`firstName\` varchar(80) NOT NULL,
        \`lastName\` varchar(80) NOT NULL,
        \`email\` varchar(254) NOT NULL,
        \`passwordHash\` varchar(255) NOT NULL,
        \`role\` enum('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL,
        \`isActive\` tinyint NOT NULL DEFAULT 1,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_users_email\` (\`email\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`patients\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`userId\` int unsigned NOT NULL,
        \`phone\` varchar(32) NOT NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_patients_user\` (\`userId\`),
        CONSTRAINT \`fk_patients_user\` FOREIGN KEY (\`userId\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`doctors\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`userId\` int unsigned NOT NULL,
        \`specialty\` varchar(120) NOT NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_doctors_user\` (\`userId\`),
        CONSTRAINT \`fk_doctors_user\` FOREIGN KEY (\`userId\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`availabilities\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`doctorId\` int unsigned NOT NULL,
        \`startDateTime\` datetime(6) NOT NULL,
        \`endDateTime\` datetime(6) NOT NULL,
        \`status\` enum('AVAILABLE', 'BOOKED', 'BLOCKED') NOT NULL DEFAULT 'AVAILABLE',
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_availabilities_doctor_interval\` (\`doctorId\`, \`startDateTime\`, \`endDateTime\`),
        KEY \`idx_availabilities_doctor_status_start\` (\`doctorId\`, \`status\`, \`startDateTime\`),
        CONSTRAINT \`chk_availabilities_start_before_end\` CHECK (\`startDateTime\` < \`endDateTime\`),
        CONSTRAINT \`fk_availabilities_doctor\` FOREIGN KEY (\`doctorId\`) REFERENCES \`doctors\` (\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`appointments\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`patientId\` int unsigned NOT NULL,
        \`availabilityId\` int unsigned NOT NULL,
        \`status\` enum('CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
        \`activeAvailabilityId\` int unsigned GENERATED ALWAYS AS (
          CASE WHEN \`status\` = 'CONFIRMED' THEN \`availabilityId\` ELSE NULL END
        ) STORED,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_appointments_active_availability\` (\`activeAvailabilityId\`),
        KEY \`idx_appointments_patient_status\` (\`patientId\`, \`status\`),
        KEY \`idx_appointments_availability\` (\`availabilityId\`),
        CONSTRAINT \`fk_appointments_patient\` FOREIGN KEY (\`patientId\`) REFERENCES \`patients\` (\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`fk_appointments_availability\` FOREIGN KEY (\`availabilityId\`) REFERENCES \`availabilities\` (\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`notifications\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`appointmentId\` int unsigned NOT NULL,
        \`recipientUserId\` int unsigned NOT NULL,
        \`type\` enum('BOOKING_CONFIRMED', 'APPOINTMENT_CANCELLED') NOT NULL,
        \`message\` text NOT NULL,
        \`status\` enum('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
        \`attemptCount\` int unsigned NOT NULL DEFAULT 0,
        \`lastError\` varchar(1024) NULL,
        \`nextAttemptAt\` datetime(6) NULL,
        \`sentAt\` datetime(6) NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        KEY \`idx_notifications_recipient_status_created\` (\`recipientUserId\`, \`status\`, \`createdAt\`),
        KEY \`idx_notifications_appointment\` (\`appointmentId\`),
        KEY \`idx_notifications_status_next_attempt\` (\`status\`, \`nextAttemptAt\`),
        CONSTRAINT \`fk_notifications_appointment\` FOREIGN KEY (\`appointmentId\`) REFERENCES \`appointments\` (\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_notifications_recipient\` FOREIGN KEY (\`recipientUserId\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `notifications`');
    await queryRunner.query('DROP TABLE `appointments`');
    await queryRunner.query('DROP TABLE `availabilities`');
    await queryRunner.query('DROP TABLE `doctors`');
    await queryRunner.query('DROP TABLE `patients`');
    await queryRunner.query('DROP TABLE `users`');
  }
}
