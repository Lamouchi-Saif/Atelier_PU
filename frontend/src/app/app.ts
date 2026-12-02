import { Component, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly logoutError = signal<string | null>(null);

  logout(): void {
    this.logoutError.set(null);
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => {
        this.logoutError.set(
          'You have been signed out on this device, but the server could not confirm logout.',
        );
        void this.router.navigateByUrl('/login');
      },
    });
  }
}
