import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type {
  AvailableSlot,
  DoctorSummary,
  PatientAppointment,
  PatientNotification,
} from '../patient.models';
import { PatientService } from '../patient.service';

const CANCELLATION_NOTICE_MS = 24 * 60 * 60 * 1000;

@Component({
  imports: [DatePipe, ReactiveFormsModule],
  selector: 'app-patient-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly patientService = inject(PatientService);

  readonly searchForm = this.formBuilder.nonNullable.group({
    specialty: [''],
    from: [this.localDateValue(new Date()), Validators.required],
    to: [this.localDateValue(this.daysFromNow(30)), Validators.required],
  });
  readonly minDate = this.localDateValue(new Date());
  readonly doctors = signal<DoctorSummary[]>([]);
  readonly slots = signal<AvailableSlot[]>([]);
  readonly appointments = signal<PatientAppointment[]>([]);
  readonly notifications = signal<PatientNotification[]>([]);
  readonly selectedDoctor = signal<DoctorSummary | null>(null);
  readonly selectedSlot = signal<AvailableSlot | null>(null);
  readonly loadingDoctors = signal(false);
  readonly loadingSlots = signal(false);
  readonly loadingAppointments = signal(false);
  readonly loadingNotifications = signal(false);
  readonly booking = signal(false);
  readonly cancellingAppointmentId = signal<number | null>(null);
  readonly markingNotificationId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAppointments();
    this.loadNotifications();
    this.searchDoctors();
  }

  searchDoctors(): void {
    if (!this.isDateRangeValid()) {
      return;
    }

    this.clearMessages();
    this.selectedDoctor.set(null);
    this.selectedSlot.set(null);
    this.slots.set([]);
    this.loadingDoctors.set(true);

    this.patientService.searchDoctors(this.searchForm.controls.specialty.value.trim()).subscribe({
      next: (response) => {
        this.doctors.set(response.items);
        this.loadingDoctors.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.messageFor(error, 'Unable to load doctors. Please try again.'));
        this.loadingDoctors.set(false);
      },
    });
  }

  chooseDoctor(doctor: DoctorSummary): void {
    if (!this.isDateRangeValid()) {
      return;
    }

    this.clearMessages();
    this.selectedDoctor.set(doctor);
    this.selectedSlot.set(null);
    this.slots.set([]);
    this.loadingSlots.set(true);

    const { from, to } = this.readSearchWindow();
    this.patientService.getDoctorAvailability(doctor.id, from, to).subscribe({
      next: (response) => {
        this.slots.set(response.items);
        this.loadingSlots.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(error, 'Unable to load appointment times. Please try again.'),
        );
        this.loadingSlots.set(false);
      },
    });
  }

  selectSlot(slot: AvailableSlot): void {
    this.selectedSlot.set(slot);
    this.successMessage.set(null);
    this.errorMessage.set(null);
  }

  confirmBooking(): void {
    const slot = this.selectedSlot();
    if (!slot || this.booking()) {
      return;
    }

    this.clearMessages();
    this.booking.set(true);
    this.patientService.bookAppointment(slot.id).subscribe({
      next: () => {
        this.booking.set(false);
        this.selectedSlot.set(null);
        this.loadAppointments();
        this.loadNotifications();
        const doctor = this.selectedDoctor();
        if (doctor) {
          this.chooseDoctor(doctor);
        }
        this.successMessage.set('Your appointment is confirmed.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(error, 'Unable to book this time. Please choose another slot.'),
        );
        this.booking.set(false);
      },
    });
  }

  cancelAppointment(appointment: PatientAppointment): void {
    if (!this.canCancel(appointment) || this.cancellingAppointmentId() !== null) {
      return;
    }

    this.clearMessages();
    this.cancellingAppointmentId.set(appointment.id);
    this.patientService.cancelAppointment(appointment.id).subscribe({
      next: () => {
        this.cancellingAppointmentId.set(null);
        this.loadAppointments();
        this.loadNotifications();
        const doctor = this.selectedDoctor();
        if (doctor) {
          this.chooseDoctor(doctor);
        }
        this.successMessage.set('Your appointment has been cancelled.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(
            error,
            'Unable to cancel this appointment. Please try again.',
            'This visit can no longer be cancelled. Confirmed visits require at least 24 hours of notice.',
          ),
        );
        this.cancellingAppointmentId.set(null);
      },
    });
  }

  canCancel(appointment: PatientAppointment): boolean {
    return (
      appointment.status === 'CONFIRMED' &&
      new Date(appointment.startDateTime).getTime() - Date.now() >= CANCELLATION_NOTICE_MS
    );
  }

  markNotificationRead(notification: PatientNotification): void {
    if (notification.readAt || this.markingNotificationId() !== null) {
      return;
    }

    this.clearMessages();
    this.markingNotificationId.set(notification.id);
    this.patientService.markNotificationRead(notification.id).subscribe({
      next: (updatedNotification) => {
        this.notifications.update((items) =>
          items.map((item) => (item.id === updatedNotification.id ? updatedNotification : item)),
        );
        this.markingNotificationId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(error, 'Unable to update this notification. Please try again.'),
        );
        this.markingNotificationId.set(null);
      },
    });
  }

  private loadAppointments(): void {
    this.loadingAppointments.set(true);
    this.patientService.listAppointments().subscribe({
      next: (response) => {
        this.appointments.set(response.items);
        this.loadingAppointments.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(error, 'Unable to load your appointments. Please try again.'),
        );
        this.loadingAppointments.set(false);
      },
    });
  }

  private loadNotifications(): void {
    this.loadingNotifications.set(true);
    this.patientService.listNotifications().subscribe({
      next: (response) => {
        this.notifications.set(response.items);
        this.loadingNotifications.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          this.messageFor(error, 'Unable to load your notifications. Please try again.'),
        );
        this.loadingNotifications.set(false);
      },
    });
  }

  private isDateRangeValid(): boolean {
    const { from, to } = this.searchForm.getRawValue();
    if (this.searchForm.invalid || from >= to) {
      this.errorMessage.set('Choose a valid date range.');
      return false;
    }
    return true;
  }

  private readSearchWindow(): { from: string; to: string } {
    const { from, to } = this.searchForm.getRawValue();
    return {
      from: this.localDateToIso(from),
      to: this.localDateToIso(to, true),
    };
  }

  private localDateToIso(value: string, includeWholeDay = false): string {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day + (includeWholeDay ? 1 : 0));
    return date.toISOString();
  }

  private localDateValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private daysFromNow(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  private messageFor(
    error: unknown,
    fallback: string,
    conflictMessage = 'That appointment time is no longer available. Refresh the times and choose another.',
  ): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return conflictMessage;
    }
    if (error instanceof HttpErrorResponse && error.status === 401) {
      return 'Your session has expired. Sign in again to continue.';
    }
    return fallback;
  }

  private clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }
}
