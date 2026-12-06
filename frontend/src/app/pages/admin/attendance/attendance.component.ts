import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AttendanceService } from '../../../core/services/attendance.service';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-admin-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
})
export class AdminAttendanceComponent implements OnInit {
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

    this.attendanceService.getAdminAttendance(params).subscribe({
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

  exportToExcel(): void {
    const data = this.attendanceRecords.map((r) => ({
      Date: new Date(r.date).toLocaleDateString(),
      StudentName: r.student?.name || 'N/A',
      StudentRegNo: r.student?.regNo || 'N/A',
      SubjectCode: r.subject?.code || 'N/A',
      SubjectName: r.subject?.name || 'N/A',
      Faculty: r.faculty?.name || 'N/A',
      Status: r.status,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'AttendanceRecords');
    XLSX.writeFile(wb, 'campuscore_all_attendance.xlsx');
  }
}
