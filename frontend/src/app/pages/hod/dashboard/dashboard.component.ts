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
export class HodDashboardComponent implements OnInit {
  department: any = {};
  studentsCount = 0;
  facultyCount = 0;
  attendanceStats: any = {
    totalRecords: 0,
    present: 0,
    absent: 0,
    percentage: 0,
  };
  lowAttendanceStudents: any[] = [];

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.loadDepartmentAnalytics();
  }

  loadDepartmentAnalytics(): void {
    this.attendanceService.getHodSummary().subscribe({
      next: (res) => {
        this.department = res.department || {};
        this.studentsCount = res.students?.totalStudents || 0;
        this.facultyCount = res.faculty?.totalFaculty || 0;
        this.attendanceStats = res.attendance || {};
      },
      error: (err) => console.error(err),
    });

    this.attendanceService.getHodLowAttendance(75).subscribe({
      next: (res) => {
        this.lowAttendanceStudents = res.students || [];
      },
      error: (err) => console.error(err),
    });
  }
}
