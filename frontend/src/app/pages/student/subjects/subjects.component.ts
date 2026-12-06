import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-student-subjects',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subjects.component.html',
  styleUrl: './subjects.component.scss',
})
export class StudentSubjectsComponent implements OnInit {
  subjects: any[] = [];
  loading = true;

  constructor(private attendanceService: AttendanceService) {}

  ngOnInit(): void {
    this.attendanceService.getStudentSubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
      },
    });
  }

  // Calculate classes needed to achieve 75%
  getClassesNeededFor75(present: number, total: number): number {
    if (total === 0) return 0;
    const currentPct = (present / total) * 100;
    if (currentPct >= 75) return 0;
    // (present + x) / (total + x) >= 0.75 => present + x >= 0.75*total + 0.75*x => 0.25*x >= 0.75*total - present => x = ceil((0.75*total - present) / 0.25)
    return Math.ceil((0.75 * total - present) / 0.25);
  }
}
