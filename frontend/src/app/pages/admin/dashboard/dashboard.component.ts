import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  systemStats: any = {
    department: 0,
    student: 0,
    faculty: 0,
    hod: 0,
    subject: 0,
  };

  attendanceStats: any = {
    totalRecords: 0,
    present: 0,
    absent: 0,
    percentage: 0,
  };

  departmentsSummary: any[] = [];
  loading = true;

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading = true;
    this.attendanceService.getAdminSummary().subscribe({
      next: (res) => {
        if (res.system) this.systemStats = res.system;
        if (res.attendance) this.attendanceStats = res.attendance;
      },
      error: (err) => console.error('Failed to load admin summary', err),
    });

    this.attendanceService.getAdminDepartmentsSummary().subscribe({
      next: (res) => {
        this.departmentsSummary = res.departments || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load departments summary', err);
        this.loading = false;
      },
    });
  }
}
