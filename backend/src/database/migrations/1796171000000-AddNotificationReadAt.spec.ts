import { Table } from 'typeorm';
import type { QueryRunner } from 'typeorm';
import { AddNotificationReadAt1796171000000 } from './1796171000000-AddNotificationReadAt.js';

describe('AddNotificationReadAt1796171000000', () => {
  const migration = new AddNotificationReadAt1796171000000();

  it('accepts an existing nullable datetime(6) column without altering it', async () => {
    const table = new Table({
      name: 'notifications',
      columns: [
        {
          name: 'readAt',
          type: 'datetime',
          precision: 6,
          isNullable: true,
        },
      ],
    });
    const query = vi.fn();
    const queryRunner = {
      getTable: vi.fn().mockResolvedValue(table),
      query,
    } as unknown as QueryRunner;

    await migration.up(queryRunner);

    expect(query).not.toHaveBeenCalled();
  });

  it('adds the column when it is absent', async () => {
    const table = new Table({ name: 'notifications', columns: [] });
    const query = vi.fn();
    const queryRunner = {
      getTable: vi.fn().mockResolvedValue(table),
      query,
    } as unknown as QueryRunner;

    await migration.up(queryRunner);

    expect(query).toHaveBeenCalledWith(
      'ALTER TABLE `notifications` ADD `readAt` datetime(6) NULL AFTER `sentAt`',
    );
  });

  it('rejects an existing column with an incompatible definition', async () => {
    const table = new Table({
      name: 'notifications',
      columns: [
        {
          name: 'readAt',
          type: 'datetime',
          precision: 3,
          isNullable: true,
        },
      ],
    });
    const query = vi.fn();
    const queryRunner = {
      getTable: vi.fn().mockResolvedValue(table),
      query,
    } as unknown as QueryRunner;

    await expect(migration.up(queryRunner)).rejects.toThrow(
      'unexpected definition',
    );
    expect(query).not.toHaveBeenCalled();
  });
});
