import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { Login } from './features/auth/login/login';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideRouter(routes)],
    })
      .compileComponents();
    sessionStorage.clear();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should redirect the root route to the login page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', Login);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Welcome back',
    );
  });

  it('should redirect unauthenticated users away from role dashboards', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/patient', Login);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Welcome back',
    );
  });
});
