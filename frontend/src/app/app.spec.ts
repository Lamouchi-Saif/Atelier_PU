import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { Login } from './features/auth/login/login';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should redirect the root route to the login page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', Login);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Sign in');
  });
});
