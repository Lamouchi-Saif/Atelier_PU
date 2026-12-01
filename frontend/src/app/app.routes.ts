import { Routes } from '@angular/router';
import { Dashboard as AdminDashboard } from './features/admin/dashboard/dashboard';
import { Login } from './features/auth/login/login';
import { Dashboard as DoctorDashboard } from './features/doctor/dashboard/dashboard';
import { Dashboard as PatientDashboard } from './features/patient/dashboard/dashboard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'patient', component: PatientDashboard },
  { path: 'doctor', component: DoctorDashboard },
  { path: 'admin', component: AdminDashboard },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
