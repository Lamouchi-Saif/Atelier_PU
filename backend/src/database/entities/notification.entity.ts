import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Appointment } from './appointment.entity.js';
import { NotificationStatus } from './notification-status.enum.js';
import { NotificationType } from './notification-type.enum.js';
import { User } from './user.entity.js';

@Entity('notifications')
@Index('idx_notifications_recipient_status_created', [
  'recipientUserId',
  'status',
  'createdAt',
])
@Index('idx_notifications_appointment', ['appointmentId'])
@Index('idx_notifications_status_next_attempt', ['status', 'nextAttemptAt'])
export class Notification {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true })
  appointmentId!: number;

  @ManyToOne(() => Appointment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointmentId' })
  appointment!: Appointment;

  @Column({ type: 'int', unsigned: true })
  recipientUserId!: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'recipientUserId' })
  recipientUser!: User;

  @Column({ type: 'enum', enum: NotificationType })
  type!: NotificationType;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'int', unsigned: true, default: 0 })
  attemptCount!: number;

  @Column({ type: 'varchar', length: 1024, nullable: true })
  lastError!: string | null;

  @Column({ type: 'datetime', precision: 6, nullable: true })
  nextAttemptAt!: Date | null;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  status!: NotificationStatus;

  @Column({ type: 'datetime', precision: 6, nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'datetime', precision: 6, nullable: true })
  readAt!: Date | null;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  createdAt!: Date;
}
