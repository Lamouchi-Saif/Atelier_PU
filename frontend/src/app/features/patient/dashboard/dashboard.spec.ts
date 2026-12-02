import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type {
  AvailableSlot,
  DoctorSummary,
  PatientAppointment,
  PatientNotification,
} from '../patient.models';
import { PatientService } from '../patient.service';
import { Dashboard } from './dashboard';

describe('Patient dashboard', () => {
  const doctor: DoctorSummary = {
    id: 12,
    firstName: 'Amina',
    lastName: 'Haddad',
    specialty: 'Cardiology',
  };
  const slot: AvailableSlot = {
    id: 45,
    doctorId: doctor.id,
    startDateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    endDateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString(),
    status: 'AVAILABLE',
  };
  const appointment: PatientAppointment = {
    id: 91,
    status: 'CONFIRMED',
    availabilityId: slot.id,
    startDateTime: slot.startDateTime,
    endDateTime: slot.endDateTime,
    doctor,
  };
  const notification: PatientNotification = {
    id: 23,
    appointmentId: appointment.id,
    type: 'BOOKING_CONFIRMED',
    message: 'Your appointment booking is confirmed.',
    status: 'PENDING',
    sentAt: null,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  const patientService = {
    listAppointments: vi.fn(),
    listNotifications: vi.fn(),
    searchDoctors: vi.fn(),
    getDoctorAvailability: vi.fn(),
    bookAppointment: vi.fn(),
    cancelAppointment: vi.fn(),
    markNotificationRead: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    patientService.listAppointments.mockReturnValue(
      of({ items: [], page: 1, limit: 100, total: 0 }),
    );
    patientService.listNotifications.mockReturnValue(
      of({ items: [notification], page: 1, limit: 100, total: 1 }),
    );
    patientService.searchDoctors.mockReturnValue(
      of({ items: [doctor], page: 1, limit: 100, total: 1 }),
    );
    patientService.getDoctorAvailability.mockReturnValue(
      of({ items: [slot], page: 1, limit: 100, total: 1 }),
    );
    patientService.bookAppointment.mockReturnValue(of(appointment));
    patientService.cancelAppointment.mockReturnValue(of(appointment));
    patientService.markNotificationRead.mockReturnValue(
      of({ ...notification, readAt: new Date().toISOString() }),
    );

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [{ provide: PatientService, useValue: patientService }],
    }).compileComponents();
  });

  it('loads doctors and the patient’s appointments on entry', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    expect(patientService.searchDoctors).toHaveBeenCalledOnce();
    expect(patientService.listAppointments).toHaveBeenCalledOnce();
    expect(patientService.listNotifications).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain('Dr. Amina Haddad');
  });

  it('rejects an invalid date range before searching', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    patientService.searchDoctors.mockClear();

    fixture.componentInstance.searchForm.setValue({
      specialty: '',
      from: '2026-12-10',
      to: '2026-12-10',
    });
    fixture.componentInstance.searchDoctors();

    expect(patientService.searchDoctors).not.toHaveBeenCalled();
    expect(fixture.componentInstance.errorMessage()).toBe('Choose a valid date range.');
  });

  it('confirms a booking and refreshes the patient appointment list', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const dashboard = fixture.componentInstance;

    dashboard.chooseDoctor(doctor);
    dashboard.selectSlot(slot);
    dashboard.confirmBooking();

    expect(patientService.bookAppointment).toHaveBeenCalledWith(slot.id);
    expect(patientService.listAppointments).toHaveBeenCalledTimes(2);
    expect(patientService.getDoctorAvailability).toHaveBeenCalledTimes(2);
    expect(dashboard.successMessage()).toBe('Your appointment is confirmed.');
    expect(dashboard.selectedSlot()).toBeNull();
  });

  it('cancels a visit and refreshes appointments, notifications, and availability', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const dashboard = fixture.componentInstance;

    dashboard.chooseDoctor(doctor);
    dashboard.cancelAppointment(appointment);

    expect(patientService.cancelAppointment).toHaveBeenCalledWith(appointment.id);
    expect(patientService.listAppointments).toHaveBeenCalledTimes(2);
    expect(patientService.listNotifications).toHaveBeenCalledTimes(2);
    expect(patientService.getDoctorAvailability).toHaveBeenCalledTimes(2);
    expect(dashboard.successMessage()).toBe('Your appointment has been cancelled.');
  });

  it('only offers cancellation at least 24 hours before a confirmed visit', () => {
    const fixture = TestBed.createComponent(Dashboard);
    const dashboard = fixture.componentInstance;

    expect(dashboard.canCancel(appointment)).toBe(true);
    expect(
      dashboard.canCancel({
        ...appointment,
        status: 'CANCELLED',
      }),
    ).toBe(false);
    expect(
      dashboard.canCancel({
        ...appointment,
        startDateTime: new Date(Date.now() + 23 * 60 * 60 * 1000).toISOString(),
      }),
    ).toBe(false);
  });

  it('marks a notification read without changing its delivery state', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();

    fixture.componentInstance.markNotificationRead(notification);

    expect(patientService.markNotificationRead).toHaveBeenCalledWith(notification.id);
    expect(fixture.componentInstance.notifications()[0].readAt).toBeTruthy();
    expect(fixture.componentInstance.notifications()[0].status).toBe('PENDING');
  });
});
