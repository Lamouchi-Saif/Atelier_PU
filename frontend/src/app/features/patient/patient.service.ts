import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/auth/auth.service';
import {
  AvailableSlot,
  DoctorSummary,
  PatientAppointment,
  PatientNotification,
  PatientPage,
} from './patient.models';

@Injectable({ providedIn: 'root' })
export class PatientService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  searchDoctors(specialty: string): Observable<PatientPage<DoctorSummary>> {
    let params = new HttpParams().set('page', 1).set('limit', 100);
    if (specialty) {
      params = params.set('specialty', specialty);
    }

    return this.http.get<PatientPage<DoctorSummary>>(`${this.apiBaseUrl}/doctors`, { params });
  }

  getDoctorAvailability(
    doctorId: number,
    from: string,
    to: string,
  ): Observable<PatientPage<AvailableSlot>> {
    const params = new HttpParams()
      .set('from', from)
      .set('to', to)
      .set('page', 1)
      .set('limit', 100);

    return this.http.get<PatientPage<AvailableSlot>>(
      `${this.apiBaseUrl}/doctors/${doctorId}/availability`,
      { params },
    );
  }

  listAppointments(): Observable<PatientPage<PatientAppointment>> {
    const params = new HttpParams().set('page', 1).set('limit', 100);
    return this.http.get<PatientPage<PatientAppointment>>(`${this.apiBaseUrl}/appointments/my`, {
      params,
    });
  }

  bookAppointment(availabilityId: number): Observable<PatientAppointment> {
    return this.http.post<PatientAppointment>(`${this.apiBaseUrl}/appointments`, {
      availabilityId,
    });
  }

  cancelAppointment(appointmentId: number): Observable<PatientAppointment> {
    return this.http.patch<PatientAppointment>(
      `${this.apiBaseUrl}/appointments/${appointmentId}/cancel`,
      {},
    );
  }

  listNotifications(): Observable<PatientPage<PatientNotification>> {
    const params = new HttpParams().set('page', 1).set('limit', 100);
    return this.http.get<PatientPage<PatientNotification>>(`${this.apiBaseUrl}/notifications`, {
      params,
    });
  }

  markNotificationRead(notificationId: number): Observable<PatientNotification> {
    return this.http.patch<PatientNotification>(
      `${this.apiBaseUrl}/notifications/${notificationId}/read`,
      {},
    );
  }
}
