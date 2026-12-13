import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-faculty-attendance-mark',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './attendance-mark.component.html',
  styleUrl: './attendance-mark.component.scss',
})
export class FacultyAttendanceMarkComponent implements OnInit {
  subjects: any[] = [];
  selectedSubjectId = '';
  selectedDate: string = this.getLocalDateString();

  students: any[] = [];
  attendanceMap: { [studentId: string]: 'present' | 'absent' } = {};
  remarksMap: { [studentId: string]: string } = {};

  submitting = false;
  loadingStudents = false;
  loadingAttendance = false;
  attendanceLoadError = '';
  private attendanceRequestId = 0;

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private attendanceService: AttendanceService
  ) {}

  private getLocalDateString(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  ngOnInit(): void {
    this.userService.getMyFacultySubjects().subscribe({
      next: (res) => {
        this.subjects = res.subjects || [];
        if (this.subjects.length > 0) {
          this.selectedSubjectId = this.subjects[0]._id;
          this.loadDepartmentStudents();
        }
      },
      error: (err) => console.error(err),
    });
  }

  loadDepartmentStudents(): void {
    const user = this.authService.getUser();
    const deptId = user?.department?._id || user?.department;
    if (!deptId) return;

    this.loadingStudents = true;
    this.userService.getDepartmentStudents(deptId).subscribe({
      next: (res) => {
        this.students = res.students || [];
        this.loadingStudents = false;
        this.loadExistingAttendance();
      },
      error: (err) => {
        console.error(err);
        this.loadingStudents = false;
      },
    });
  }

  onSessionChange(): void {
    this.loadExistingAttendance();
  }

  loadExistingAttendance(): void {
    this.markAll('present');
    this.remarksMap = {};
    this.attendanceLoadError = '';

    if (!this.selectedSubjectId || !this.selectedDate || this.students.length === 0) {
      this.loadingAttendance = false;
      return;
    }

    const requestId = ++this.attendanceRequestId;
    this.loadingAttendance = true;

    this.attendanceService
      .getFacultyAttendance({
        subject: this.selectedSubjectId,
        date: this.selectedDate,
        limit: 1000,
      })
      .subscribe({
        next: (res) => {
          if (requestId !== this.attendanceRequestId) return;
          const records = res.attendance || [];
          records.forEach((rec: any) => {
            const studentId = rec.student?._id || rec.student;
            if (studentId && this.attendanceMap[studentId] !== undefined) {
              this.attendanceMap[studentId] = rec.status === 'absent' ? 'absent' : 'present';
              if (rec.remarks) {
                this.remarksMap[studentId] = rec.remarks;
              }
            }
          });
          this.loadingAttendance = false;
        },
        error: (err) => {
          if (requestId !== this.attendanceRequestId) return;
          console.error(err);
          this.attendanceLoadError =
            err.error?.message ||
            'Unable to load saved attendance for this session. Submit is disabled to prevent overwriting.';
          this.loadingAttendance = false;
        },
      });
  }

  markAll(status: 'present' | 'absent'): void {
    this.students.forEach((s) => {
      this.attendanceMap[s._id] = status;
    });
  }

  toggleStatus(studentId: string): void {
    this.attendanceMap[studentId] =
      this.attendanceMap[studentId] === 'present' ? 'absent' : 'present';
  }

  getPresentCount(): number {
    return Object.values(this.attendanceMap).filter((s) => s === 'present').length;
  }

  getAbsentCount(): number {
    return Object.values(this.attendanceMap).filter((s) => s === 'absent').length;
  }

  submitAttendance(): void {
    if (this.loadingAttendance || this.attendanceLoadError) {
      return;
    }

    if (!this.selectedSubjectId || !this.selectedDate) {
      Swal.fire({
        icon: 'warning',
        title: 'Selection Required',
        text: 'Please select a subject and valid session date',
      });
      return;
    }

    if (this.students.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Students',
        text: 'No student roster available to mark',
      });
      return;
    }

    const records = this.students.map((s) => ({
      student: s._id,
      status: this.attendanceMap[s._id] || 'present',
      remarks: this.remarksMap[s._id] || '',
    }));

    this.submitting = true;

    this.attendanceService
      .markBatchAttendance({
        subject: this.selectedSubjectId,
        date: this.selectedDate,
        records,
      })
      .subscribe({
        next: (res) => {
          this.submitting = false;
          Swal.fire({
            icon: 'success',
            title: 'Attendance Recorded',
            text: `Successfully logged attendance for ${records.length} students (${this.getPresentCount()} present, ${this.getAbsentCount()} absent)`,
            confirmButtonColor: '#1e40af',
          });
        },
        error: (err) => {
          this.submitting = false;
          Swal.fire({
            icon: 'error',
            title: 'Submission Error',
            text: err.error?.message || 'Failed to submit attendance session',
          });
        },
      });
  }
}
