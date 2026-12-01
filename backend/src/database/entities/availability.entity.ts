import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { AvailabilityStatus } from './availability-status.enum.js';
import { Doctor } from './doctor.entity.js';

@Entity('availabilities')
@Check('chk_availabilities_start_before_end', '`startDateTime` < `endDateTime`')
@Unique('uq_availabilities_doctor_interval', [
  'doctorId',
  'startDateTime',
  'endDateTime',
])
@Index('idx_availabilities_doctor_status_start', [
  'doctorId',
  'status',
  'startDateTime',
])
export class Availability {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true })
  doctorId!: number;

  @ManyToOne(() => Doctor, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'doctorId' })
  doctor!: Doctor;

  @Column({ type: 'datetime', precision: 6 })
  startDateTime!: Date;

  @Column({ type: 'datetime', precision: 6 })
  endDateTime!: Date;

  @Column({
    type: 'enum',
    enum: AvailabilityStatus,
    default: AvailabilityStatus.AVAILABLE,
  })
  status!: AvailabilityStatus;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
