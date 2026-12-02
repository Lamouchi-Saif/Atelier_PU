import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { Observable, finalize, of, tap } from 'rxjs';
import { LoginRequest, LoginResponse, AuthUser } from './auth.models';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});

const ACCESS_TOKEN_KEY = 'medirendezvous.accessToken';
const AUTH_USER_KEY = 'medirendezvous.authUser';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);
  private readonly currentUserSignal = signal<AuthUser | null>(
    this.readStoredUser(),
  );
  readonly currentUser = this.currentUserSignal.asReadonly();

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiBaseUrl}/auth/login`, credentials)
      .pipe(
        tap((response) => {
          sessionStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
          sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(response.user));
          this.currentUserSignal.set(response.user);
        }),
      );
  }

  logout(): Observable<void> {
    if (!this.getAccessToken()) {
      this.clearSession();
      return of(void 0);
    }

    return this.http
      .post<void>(`${this.apiBaseUrl}/auth/logout`, {})
      .pipe(finalize(() => this.clearSession()));
  }

  getAccessToken(): string | null {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return Boolean(this.getAccessToken() && this.currentUserSignal());
  }

  private readStoredUser(): AuthUser | null {
    const storedUser = sessionStorage.getItem(AUTH_USER_KEY);
    if (!storedUser) {
      return null;
    }

    try {
      const user: unknown = JSON.parse(storedUser);
      if (this.isAuthUser(user)) {
        return user;
      }
    } catch {
      this.clearSession();
      return null;
    }
    this.clearSession();
    return null;
  }

  private isAuthUser(value: unknown): value is AuthUser {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const user = value as Record<string, unknown>;
    return (
      typeof user['id'] === 'number' &&
      typeof user['firstName'] === 'string' &&
      typeof user['lastName'] === 'string' &&
      typeof user['email'] === 'string' &&
      (user['role'] === 'PATIENT' ||
        user['role'] === 'DOCTOR' ||
        user['role'] === 'ADMIN')
    );
  }

  private clearSession(): void {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
    this.currentUserSignal.set(null);
  }
}
