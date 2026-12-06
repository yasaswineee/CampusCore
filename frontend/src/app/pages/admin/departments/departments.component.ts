import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DepartmentService } from '../../../core/services/department.service';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './departments.component.html',
  styleUrl: './departments.component.scss',
})
export class DepartmentsComponent implements OnInit {
  departments: any[] = [];
  search = '';
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  limit = 10;

  showForm = false;
  isEdit = false;

  departmentId = '';
  departmentName = '';
  departmentCode = '';
  departmentDesc = '';

  constructor(private departmentService: DepartmentService) {}

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(): void {
    this.departmentService
      .getDepartments(this.currentPage, this.limit, this.search)
      .subscribe({
        next: (response) => {
          this.departments = response.departments || [];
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
            text: error.error?.message || 'Unable to load departments',
          });
        },
      });
  }

  searchDepartments(): void {
    this.currentPage = 1;
    this.loadDepartments();
  }

  openAddForm(): void {
    this.isEdit = false;
    this.departmentId = '';
    this.departmentName = '';
    this.departmentCode = '';
    this.departmentDesc = '';
    this.showForm = true;
  }

  openEditForm(department: any): void {
    this.isEdit = true;
    this.departmentId = department._id;
    this.departmentName = department.name;
    this.departmentCode = department.code;
    this.departmentDesc = department.description || '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
  }

  saveDepartment(): void {
    if (!this.departmentName.trim() || !this.departmentCode.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Fields',
        text: 'Please enter department name and code',
      });
      return;
    }

    const data = {
      name: this.departmentName.trim(),
      code: this.departmentCode.trim().toUpperCase(),
      description: this.departmentDesc.trim(),
    };

    if (this.isEdit) {
      this.departmentService
        .updateDepartment(this.departmentId, data)
        .subscribe({
          next: (response) => {
            Swal.fire({
              icon: 'success',
              title: 'Updated',
              text: response.message || 'Department updated successfully',
              timer: 1500,
              showConfirmButton: false,
            });
            this.closeForm();
            this.loadDepartments();
          },
          error: (error) => {
            Swal.fire({
              icon: 'error',
              title: 'Update Failed',
              text: error.error?.message || 'Unable to update department',
            });
          },
        });
    } else {
      this.departmentService.createDepartment(data).subscribe({
        next: (response) => {
          Swal.fire({
            icon: 'success',
            title: 'Created',
            text: response.message || 'Department created successfully',
            timer: 1500,
            showConfirmButton: false,
          });
          this.closeForm();
          this.loadDepartments();
        },
        error: (error) => {
          Swal.fire({
            icon: 'error',
            title: 'Creation Failed',
            text: error.error?.message || 'Unable to create department',
          });
        },
      });
    }
  }

  deleteDepartment(id: string): void {
    Swal.fire({
      title: 'Delete Department?',
      text: 'Are you sure? This will remove this academic department.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
    }).then((result) => {
      if (result.isConfirmed) {
        this.departmentService.deleteDepartment(id).subscribe({
          next: (response) => {
            Swal.fire({
              icon: 'success',
              title: 'Deleted',
              text: response.message || 'Department deleted successfully',
              timer: 1500,
              showConfirmButton: false,
            });
            this.loadDepartments();
          },
          error: (error) => {
            Swal.fire({
              icon: 'error',
              title: 'Delete Failed',
              text: error.error?.message || 'Unable to delete department',
            });
          },
        });
      }
    });
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadDepartments();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadDepartments();
    }
  }

  exportToExcel(): void {
    const data = this.departments.map((dept) => ({
      Name: dept.name,
      Code: dept.code,
      HOD: dept.hod ? dept.hod.name : 'Not Assigned',
      Description: dept.description || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Departments');
    XLSX.writeFile(workbook, 'campuscore_departments.xlsx');
  }
}
