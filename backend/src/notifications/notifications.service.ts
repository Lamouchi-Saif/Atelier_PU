import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { Notification } from '../database/entities/notification.entity.js';
import { NotificationStatus } from '../database/entities/notification-status.enum.js';
import { NotificationType } from '../database/entities/notification-type.enum.js';
import { NotificationSearchDto } from './dto/notification-search.dto.js';

export interface NotificationResponse {
  id: number;
  appointmentId: number;
  type: NotificationType;
  message: string;
  status: NotificationStatus;
  sentAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly dataSource: DataSource) {}

  async listForUser(user: AuthenticatedUser, query: NotificationSearchDto) {
    const [notifications, total] = await this.dataSource
      .getRepository(Notification)
      .findAndCount({
        where: { recipientUserId: user.id },
        order: { createdAt: 'DESC' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      });

    return {
      items: notifications.map((notification) =>
        this.toResponse(notification),
      ),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async markRead(
    user: AuthenticatedUser,
    notificationId: number,
  ): Promise<NotificationResponse> {
    const repository = this.dataSource.getRepository(Notification);
    const notification = await repository.findOneBy({
      id: notificationId,
      recipientUserId: user.id,
    });
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (!notification.readAt) {
      notification.readAt = new Date();
      await repository.save(notification);
    }
    return this.toResponse(notification);
  }

  private toResponse(notification: Notification): NotificationResponse {
    return {
      id: notification.id,
      appointmentId: notification.appointmentId,
      type: notification.type,
      message: notification.message,
      status: notification.status,
      sentAt: notification.sentAt,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }
}
