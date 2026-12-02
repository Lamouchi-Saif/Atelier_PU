import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { UserRole } from './auth.models';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() || router.createUrlTree(['/login']);
};

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.currentUser();
  const requiredRole = route.data['role'];

  if (!auth.isAuthenticated() || !user) {
    return router.createUrlTree(['/login']);
  }

  if (requiredRole === user.role) {
    return true;
  }

  switch (user.role) {
    case UserRole.PATIENT:
      return router.createUrlTree(['/patient']);
    case UserRole.DOCTOR:
      return router.createUrlTree(['/doctor']);
    case UserRole.ADMIN:
      return router.createUrlTree(['/admin']);
    default:
      return router.createUrlTree(['/login']);
  }
};
