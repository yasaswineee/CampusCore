import { Routes } from '@angular/router';

import { LoginComponent } from './pages/auth/login/login.component';
import { MainLayoutComponent } from './shared/layout/main-layout/main-layout.component';

// Admin Pages
import { AdminDashboardComponent } from './pages/admin/dashboard/dashboard.component';
import { DepartmentsComponent } from './pages/admin/departments/departments.component';
import { SubjectsComponent } from './pages/admin/subjects/subjects.component';
import { AdminUsersComponent } from './pages/admin/users/users.component';
import { AdminAttendanceComponent } from './pages/admin/attendance/attendance.component';
import { AdminAuditLogsComponent } from './pages/admin/audit-logs/audit-logs.component';

// HOD Pages
import { HodDashboardComponent } from './pages/hod/dashboard/dashboard.component';
import { HodFacultyComponent } from './pages/hod/faculty/faculty.component';
import { HodStudentsComponent } from './pages/hod/students/students.component';
import { HodSubjectsComponent } from './pages/hod/subjects/subjects.component';
import { HodAttendanceComponent } from './pages/hod/attendance/attendance.component';

// Faculty Pages
import { FacultyDashboardComponent } from './pages/faculty/dashboard/dashboard.component';
import { FacultyAttendanceMarkComponent } from './pages/faculty/attendance-mark/attendance-mark.component';
import { FacultyAttendanceComponent } from './pages/faculty/attendance/attendance.component';
import { FacultySubjectsComponent } from './pages/faculty/subjects/subjects.component';

// Student Pages
import { StudentDashboardComponent } from './pages/student/dashboard/dashboard.component';
import { StudentSubjectsComponent } from './pages/student/subjects/subjects.component';
import { StudentAttendanceComponent } from './pages/student/attendance/attendance.component';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: 'admin',
    component: MainLayoutComponent,
    canActivate: [authGuard, () => roleGuard('admin')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'departments', component: DepartmentsComponent },
      { path: 'subjects', component: SubjectsComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'attendance', component: AdminAttendanceComponent },
      { path: 'audit-logs', component: AdminAuditLogsComponent },
    ],
  },
  {
    path: 'hod',
    component: MainLayoutComponent,
    canActivate: [authGuard, () => roleGuard('hod')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: HodDashboardComponent },
      { path: 'faculty', component: HodFacultyComponent },
      { path: 'students', component: HodStudentsComponent },
      { path: 'subjects', component: HodSubjectsComponent },
      { path: 'attendance', component: HodAttendanceComponent },
    ],
  },
  {
    path: 'faculty',
    component: MainLayoutComponent,
    canActivate: [authGuard, () => roleGuard('faculty')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: FacultyDashboardComponent },
      { path: 'attendance/mark', component: FacultyAttendanceMarkComponent },
      { path: 'attendance', component: FacultyAttendanceComponent },
      { path: 'subjects', component: FacultySubjectsComponent },
    ],
  },
  {
    path: 'student',
    component: MainLayoutComponent,
    canActivate: [authGuard, () => roleGuard('student')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: StudentDashboardComponent },
      { path: 'subjects', component: StudentSubjectsComponent },
      { path: 'attendance', component: StudentAttendanceComponent },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
