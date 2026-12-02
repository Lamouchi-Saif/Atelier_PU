import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserRole } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login-page',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  isSubmitting = false;
  errorMessage: string | null = null;

  submit(): void {
    this.errorMessage = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.auth.login(this.form.getRawValue()).subscribe({
      next: ({ user }) => {
        const destination = this.destinationForRole(user.role);
        void this.router.navigateByUrl(destination);
      },
      error: (error: unknown) => {
        this.errorMessage =
          error instanceof HttpErrorResponse && error.status === 401
            ? 'The email or password is incorrect.'
            : 'Unable to sign in right now. Check your connection and try again.';
        this.isSubmitting = false;
      },
    });
  }

  private destinationForRole(role: UserRole): string {
    switch (role) {
      case UserRole.PATIENT:
        return '/patient';
      case UserRole.DOCTOR:
        return '/doctor';
      case UserRole.ADMIN:
        return '/admin';
      default:
        return '/login';
    }
  }
}
