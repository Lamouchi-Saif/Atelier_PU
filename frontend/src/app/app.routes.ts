import { Routes } from '@angular/router';
import { UserRole } from './core/auth/auth.models';
import { authGuard, roleGuard } from './core/auth/auth.guard';
import { Dashboard as AdminDashboard } from './features/admin/dashboard/dashboard';
import { Login } from './features/auth/login/login';
import { Dashboard as DoctorDashboard } from './features/doctor/dashboard/dashboard';
import { Dashboard as PatientDashboard } from './features/patient/dashboard/dashboard';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: 'patient',
    component: PatientDashboard,
    canActivate: [authGuard, roleGuard],
    data: { role: UserRole.PATIENT },
  },
  {
    path: 'doctor',
    component: DoctorDashboard,
    canActivate: [authGuard, roleGuard],
    data: { role: UserRole.DOCTOR },
  },
  {
    path: 'admin',
    component: AdminDashboard,
    canActivate: [authGuard, roleGuard],
    data: { role: UserRole.ADMIN },
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
