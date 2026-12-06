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
export class StudentDashboardComponent implements OnInit {
  summary: any = {
    totalClasses: 0,
    present: 0,
    absent: 0,
    percentage: 0,
    isLowAttendance: false,
  };

  subjectStats: any[] = [];
  lowAttendanceSubjects: any[] = [];
  loading = true;

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.attendanceService.getStudentSummary().subscribe({
      next: (res) => {
        if (res.overall) this.summary = res.overall;
      },
      error: (err) => console.error(err),
    });

    this.attendanceService.getStudentSubjects().subscribe({
      next: (res) => {
        this.subjectStats = res.subjects || [];
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
      },
    });

    this.attendanceService.getStudentLowAttendance(75).subscribe({
      next: (res) => {
        this.lowAttendanceSubjects = res.lowAttendanceSubjects || [];
      },
      error: (err) => console.error(err),
    });
  }
}
