import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNotificationReadAt1796171000000 implements MigrationInterface {
  name = 'AddNotificationReadAt1796171000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `notifications` ADD `readAt` datetime(6) NULL AFTER `sentAt`',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `notifications` DROP COLUMN `readAt`',
    );
  }
}
