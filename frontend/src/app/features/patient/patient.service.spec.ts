import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../core/auth/auth.service';
import { PatientService } from './patient.service';

describe('PatientService', () => {
  let service: PatientService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://api.test' },
      ],
    });
    service = TestBed.inject(PatientService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('searches doctors with the specialty and pagination filters', () => {
    service.searchDoctors('Cardiology').subscribe();

    const request = httpTestingController.expectOne(
      'http://api.test/doctors?page=1&limit=100&specialty=Cardiology',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, limit: 100, total: 0 });
  });

  it('loads doctor availability for the selected date window', () => {
    service
      .getDoctorAvailability(12, '2026-12-02T00:00:00.000Z', '2027-01-02T00:00:00.000Z')
      .subscribe();

    const request = httpTestingController.expectOne(
      (candidate) =>
        candidate.url === 'http://api.test/doctors/12/availability' &&
        candidate.params.get('from') === '2026-12-02T00:00:00.000Z' &&
        candidate.params.get('to') === '2027-01-02T00:00:00.000Z' &&
        candidate.params.get('page') === '1' &&
        candidate.params.get('limit') === '100',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 1, limit: 100, total: 0 });
  });

  it('uses the patient appointment endpoints for listing, booking, and cancellation', () => {
    service.listAppointments().subscribe();
    const listRequest = httpTestingController.expectOne(
      'http://api.test/appointments/my?page=1&limit=100',
    );
    expect(listRequest.request.method).toBe('GET');
    listRequest.flush({ items: [], page: 1, limit: 100, total: 0 });

    service.bookAppointment(45).subscribe();
    const bookingRequest = httpTestingController.expectOne('http://api.test/appointments');
    expect(bookingRequest.request.method).toBe('POST');
    expect(bookingRequest.request.body).toEqual({ availabilityId: 45 });
    bookingRequest.flush({});

    service.cancelAppointment(91).subscribe();
    const cancellationRequest = httpTestingController.expectOne(
      'http://api.test/appointments/91/cancel',
    );
    expect(cancellationRequest.request.method).toBe('PATCH');
    cancellationRequest.flush({});

    service.listNotifications().subscribe();
    const notificationsRequest = httpTestingController.expectOne(
      'http://api.test/notifications?page=1&limit=100',
    );
    expect(notificationsRequest.request.method).toBe('GET');
    notificationsRequest.flush({ items: [], page: 1, limit: 100, total: 0 });

    service.markNotificationRead(23).subscribe();
    const readRequest = httpTestingController.expectOne('http://api.test/notifications/23/read');
    expect(readRequest.request.method).toBe('PATCH');
    readRequest.flush({});
  });
});
