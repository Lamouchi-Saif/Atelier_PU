import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { LoginResponse } from './auth.models';

describe('AuthService', () => {
  let authService: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    authService = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('stores the access token and public user after successful login', () => {
    const response: LoginResponse = {
      accessToken: 'test-token',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: 1,
        firstName: 'Patient',
        lastName: 'One',
        email: 'patient@example.test',
        role: 'PATIENT',
      },
    };

    authService.login({
      email: 'patient@example.test',
      password: 'valid-password',
    }).subscribe();

    httpTesting.expectOne('http://localhost:3000/auth/login').flush(response);
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.currentUser()).toEqual(response.user);
    expect(sessionStorage.getItem('medirendezvous.accessToken')).toBe('test-token');
  });

  it('clears local session data after logout', () => {
    sessionStorage.setItem('medirendezvous.accessToken', 'test-token');
    sessionStorage.setItem(
      'medirendezvous.authUser',
      JSON.stringify({
        id: 1,
        firstName: 'Patient',
        lastName: 'One',
        email: 'patient@example.test',
        role: 'PATIENT',
      }),
    );
    authService = TestBed.inject(AuthService);

    authService.logout().subscribe();
    httpTesting
      .expectOne('http://localhost:3000/auth/logout')
      .flush(null);

    expect(authService.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('medirendezvous.accessToken')).toBeNull();
  });
});
