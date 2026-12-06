import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-student-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
})
export class StudentAttendanceComponent implements OnInit {
  attendanceRecords: any[] = [];
  statusFilter = '';
  dateFilter = '';
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  limit = 15;

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.loadAttendance();
  }

  loadAttendance(): void {
    const params: any = {
      page: this.currentPage,
      limit: this.limit,
    };
    if (this.statusFilter) params.status = this.statusFilter;
    if (this.dateFilter) params.date = this.dateFilter;

    this.attendanceService.getMyAttendance(params).subscribe({
      next: (res) => {
        this.attendanceRecords = res.attendance || [];
        this.currentPage = res.currentPage || 1;
        this.totalPages = res.totalPages || 1;
        this.totalItems = res.totalItems || 0;
      },
      error: (err) => console.error(err),
    });
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadAttendance();
  }
}
