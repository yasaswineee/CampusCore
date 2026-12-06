import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class FacultyDashboardComponent implements OnInit {
  subjects: any[] = [];
  recentAttendance: any[] = [];
  totalClassesMarked = 0;

  constructor(
    private userService: UserService,
    private attendanceService: AttendanceService
  ) {}

  ngOnInit(): void {
    this.userService.getMyFacultySubjects().subscribe({
      next: (res) => (this.subjects = res.subjects || []),
      error: (err) => console.error(err),
    });

    this.attendanceService.getFacultyAttendance({ limit: 5 }).subscribe({
      next: (res) => {
        this.recentAttendance = res.attendance || [];
        this.totalClassesMarked = res.totalItems || 0;
      },
      error: (err) => console.error(err),
    });
  }
}
