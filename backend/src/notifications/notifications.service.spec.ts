import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Notification } from '../database/entities/notification.entity.js';
import { NotificationStatus } from '../database/entities/notification-status.enum.js';
import { NotificationType } from '../database/entities/notification-type.enum.js';
import { UserRole } from '../database/entities/user-role.enum.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  const user: AuthenticatedUser = {
    id: 8,
    firstName: 'Patient',
    lastName: 'Example',
    email: 'patient@example.test',
    role: UserRole.PATIENT,
  };
  const notification = {
    id: 14,
    appointmentId: 31,
    recipientUserId: user.id,
    type: NotificationType.BOOKING_CONFIRMED,
    message: 'Your appointment booking is confirmed.',
    status: NotificationStatus.PENDING,
    sentAt: null,
    readAt: null,
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    attemptCount: 0,
    lastError: 'internal delivery detail',
    nextAttemptAt: null,
  } as Notification;
  const repository = {
    findAndCount: vi.fn(),
    findOneBy: vi.fn(),
    save: vi.fn(),
  };
  const dataSource = {
    getRepository: vi.fn(() => repository),
  } as unknown as DataSource;
  const service = new NotificationsService(dataSource);

  beforeEach(() => {
    vi.clearAllMocks();
    notification.readAt = null;
    repository.findAndCount.mockResolvedValue([[notification], 1]);
    repository.findOneBy.mockResolvedValue(notification);
    repository.save.mockImplementation(async (value) => value);
  });

  it('lists only the current user’s notifications and omits delivery internals', async () => {
    const result = await service.listForUser(user, { page: 1, limit: 20 });

    expect(repository.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { recipientUserId: user.id },
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 20,
      }),
    );
    expect(result.items[0]).toMatchObject({
      id: notification.id,
      appointmentId: notification.appointmentId,
      status: NotificationStatus.PENDING,
      readAt: null,
    });
    expect(result.items[0]).not.toHaveProperty('lastError');
    expect(result.items[0]).not.toHaveProperty('attemptCount');
  });

  it('marks a notification read without changing its delivery status', async () => {
    const result = await service.markRead(user, notification.id);

    expect(repository.findOneBy).toHaveBeenCalledWith({
      id: notification.id,
      recipientUserId: user.id,
    });
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: NotificationStatus.PENDING,
        readAt: expect.any(Date),
      }),
    );
    expect(result.readAt).toBeInstanceOf(Date);
    expect(result.status).toBe(NotificationStatus.PENDING);
  });

  it('returns not found when another user attempts to read a notification', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(
      service.markRead(user, notification.id),
    ).rejects.toThrow(NotFoundException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
