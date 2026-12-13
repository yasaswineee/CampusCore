import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SubjectService } from '../../../core/services/subject.service';
import { DepartmentService } from '../../../core/services/department.service';
import { UserService } from '../../../core/services/user.service';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-subjects',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './subjects.component.html',
  styleUrl: './subjects.component.scss',
})
export class SubjectsComponent implements OnInit {
  subjects: any[] = [];
  departments: any[] = [];
  facultyList: any[] = [];

  search = '';
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  limit = 10;

  showForm = false;
  isEdit = false;

  subjectId = '';
  subjectName = '';
  subjectCode = '';
  semester = 1;
  credits = 3;
  selectedDepartments: string[] = [];
  selectedFaculty = '';

  constructor(
    private subjectService: SubjectService,
    private departmentService: DepartmentService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadSubjects();
    this.loadDepartments();
    this.loadFaculty();
  }

  loadSubjects(): void {
    this.subjectService
      .getSubjects(this.currentPage, this.limit, this.search)
      .subscribe({
        next: (response) => {
          this.subjects = response.subjects || [];
          if (response.pagination) {
            this.currentPage = response.pagination.currentPage;
            this.totalPages = response.pagination.totalPages;
            this.totalItems = response.pagination.totalItems;
            this.limit = response.pagination.limit;
          }
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: error.error?.message || 'Unable to load subjects',
          });
        },
      });
  }

  loadDepartments(): void {
    this.departmentService.getDepartments(1, 100, '').subscribe({
      next: (response) => {
        this.departments = response.departments || [];
      },
      error: (error) => {
        console.error(error);
      },
    });
  }

  loadFaculty(): void {
    this.userService.getUsers({ role: 'faculty', limit: 100 }).subscribe({
      next: (response) => {
        this.facultyList = response.users || [];
      },
      error: (error) => {
        console.error(error);
      },
    });
  }

  searchSubjects(): void {
    this.currentPage = 1;
    this.loadSubjects();
  }

  openAddForm(): void {
    this.isEdit = false;
    this.subjectId = '';
    this.subjectName = '';
    this.subjectCode = '';
    this.semester = 1;
    this.credits = 3;
    this.selectedDepartments = [];
    this.selectedFaculty = '';
    this.showForm = true;
  }

  openEditForm(subject: any): void {
    this.isEdit = true;
    this.subjectId = subject._id;
    this.subjectName = subject.name;
    this.subjectCode = subject.code;
    this.semester = subject.semester || 1;
    this.credits = subject.credits || 3;
    this.selectedDepartments = subject.departments
      ? subject.departments.map((d: any) => d._id || d)
      : [];
    this.selectedFaculty = subject.faculty?._id || subject.faculty || '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
  }

  toggleDepartment(deptId: string): void {
    const idx = this.selectedDepartments.indexOf(deptId);
    if (idx > -1) {
      this.selectedDepartments.splice(idx, 1);
    } else {
      this.selectedDepartments.push(deptId);
    }
  }

  isDeptSelected(deptId: string): boolean {
    return this.selectedDepartments.includes(deptId);
  }

  saveSubject(): void {
    if (!this.subjectName.trim() || !this.subjectCode.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please enter subject name and code',
      });
      return;
    }

    if (this.selectedDepartments.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Department Required',
        text: 'Please select at least one department for this subject',
      });
      return;
    }

    const data = {
      name: this.subjectName.trim(),
      code: this.subjectCode.trim().toUpperCase(),
      semester: this.semester,
      credits: this.credits,
      departments: this.selectedDepartments,
      faculty: this.selectedFaculty || null,
    };

    if (this.isEdit) {
      this.subjectService.updateSubject(this.subjectId, data).subscribe({
        next: (response) => {
          Swal.fire({
            icon: 'success',
            title: 'Updated',
            text: response.message || 'Subject updated successfully',
            timer: 1500,
            showConfirmButton: false,
          });
          this.closeForm();
          this.loadSubjects();
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: error.error?.message || 'Unable to update subject',
          });
        },
      });
    } else {
      this.subjectService.createSubject(data).subscribe({
        next: (response) => {
          Swal.fire({
            icon: 'success',
            title: 'Created',
            text: response.message || 'Subject created successfully',
            timer: 1500,
            showConfirmButton: false,
          });
          this.closeForm();
          this.loadSubjects();
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Creation Failed',
            text: error.error?.message || 'Unable to create subject',
          });
        },
      });
    }
  }

  deleteSubject(id: string): void {
    Swal.fire({
      title: 'Delete Subject?',
      text: 'Are you sure you want to delete this course?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
    }).then((result) => {
      if (result.isConfirmed) {
        this.subjectService.deleteSubject(id).subscribe({
          next: (response) => {
            Swal.fire({
              icon: 'success',
              title: 'Deleted',
              text: response.message || 'Subject deleted',
              timer: 1500,
              showConfirmButton: false,
            });
            this.loadSubjects();
          },
          error: (error) => {
            Swal.fire({
              icon: 'error',
              title: 'Delete Failed',
              text: error.error?.message || 'Unable to delete subject',
            });
          },
        });
      }
    });
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadSubjects();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadSubjects();
    }
  }

  exportToExcel(): void {
    const data = this.subjects.map((sub) => ({
      Code: sub.code,
      Name: sub.name,
      Semester: sub.semester || 1,
      Credits: sub.credits || 3,
      Departments: sub.departments
        ? sub.departments.map((d: any) => d.name).join(', ')
        : 'None',
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Subjects');
    XLSX.writeFile(workbook, 'campuscore_subjects.xlsx');
  }
}
