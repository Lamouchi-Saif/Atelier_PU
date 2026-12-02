import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNotificationReadAt1796171000000 implements MigrationInterface {
  name = 'AddNotificationReadAt1796171000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const notificationsTable = await queryRunner.getTable('notifications');
    if (!notificationsTable) {
      throw new Error('The notifications table does not exist');
    }

    const existingColumn = notificationsTable.findColumnByName('readAt');
    if (existingColumn) {
      if (
        existingColumn.type.toLowerCase() !== 'datetime' ||
        existingColumn.precision !== 6 ||
        !existingColumn.isNullable
      ) {
        throw new Error(
          'The existing notifications.readAt column has an unexpected definition',
        );
      }
      return;
    }

    await queryRunner.query(
      'ALTER TABLE `notifications` ADD `readAt` datetime(6) NULL AFTER `sentAt`',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `notifications` DROP COLUMN `readAt`');
  }
}
