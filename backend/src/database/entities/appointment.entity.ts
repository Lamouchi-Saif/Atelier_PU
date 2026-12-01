import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AppointmentStatus } from './appointment-status.enum.js';
import { Availability } from './availability.entity.js';
import { Patient } from './patient.entity.js';

@Entity('appointments')
@Index('uq_appointments_active_availability', ['activeAvailabilityId'], {
  unique: true,
})
@Index('idx_appointments_patient_status', ['patientId', 'status'])
@Index('idx_appointments_availability', ['availabilityId'])
export class Appointment {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ type: 'int', unsigned: true })
  patientId!: number;

  @ManyToOne(() => Patient, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'patientId' })
  patient!: Patient;

  @Column({ type: 'int', unsigned: true })
  availabilityId!: number;

  @ManyToOne(() => Availability, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'availabilityId' })
  availability!: Availability;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status!: AppointmentStatus;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: true,
    asExpression:
      "CASE WHEN `status` = 'CONFIRMED' THEN `availabilityId` ELSE NULL END",
    generatedType: 'STORED',
    insert: false,
    update: false,
  })
  activeAvailabilityId!: number | null;

  @CreateDateColumn({ type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime', precision: 6 })
  updatedAt!: Date;
}
