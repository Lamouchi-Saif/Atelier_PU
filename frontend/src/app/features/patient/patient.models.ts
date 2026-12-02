export interface PatientPage<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface DoctorSummary {
  id: number;
  firstName: string;
  lastName: string;
  specialty: string;
}

export interface AvailableSlot {
  id: number;
  doctorId: number;
  startDateTime: string;
  endDateTime: string;
  status: 'AVAILABLE' | 'BOOKED' | 'BLOCKED';
}

export type PatientAppointmentStatus = 'CONFIRMED' | 'CANCELLED';

export interface PatientAppointment {
  id: number;
  status: PatientAppointmentStatus;
  availabilityId: number;
  startDateTime: string;
  endDateTime: string;
  doctor: Pick<DoctorSummary, 'id' | 'firstName' | 'lastName' | 'specialty'>;
}

export interface PatientNotification {
  id: number;
  appointmentId: number;
  type: 'BOOKING_CONFIRMED' | 'APPOINTMENT_CANCELLED';
  message: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
}
