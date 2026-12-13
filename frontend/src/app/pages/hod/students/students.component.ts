import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-hod-students',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './students.component.html',
  styleUrl: './students.component.scss',
})
export class HodStudentsComponent implements OnInit {
  studentsList: any[] = [];
  loading = true;

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.attendanceService.getHodLowAttendance(75, true).subscribe({
      next: (res) => {
        this.studentsList = res.students || [];
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
      },
    });
  }
}
