import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { DepartmentService } from '../../../core/services/department.service';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class AdminUsersComponent implements OnInit {
  users: any[] = [];
  departments: any[] = [];

  search = '';
  roleFilter = '';
  departmentFilter = '';
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  limit = 10;

  showForm = false;
  isEdit = false;

  userId = '';
  name = '';
  email = '';
  password = '';
  role = 'student';
  departmentId = '';
  regNo = '';
  phone = '';
  semester = 1;

  constructor(
    private userService: UserService,
    private departmentService: DepartmentService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.loadDepartments();
  }

  loadUsers(): void {
    const params: any = {
      page: this.currentPage,
      limit: this.limit,
      search: this.search,
    };
    if (this.roleFilter) params.role = this.roleFilter;
    if (this.departmentFilter) params.department = this.departmentFilter;

    this.userService.getUsers(params).subscribe({
      next: (res) => {
        this.users = res.users || [];
        if (res.pagination) {
          this.currentPage = res.pagination.currentPage;
          this.totalPages = res.pagination.totalPages;
          this.totalItems = res.pagination.totalItems;
        }
      },
      error: (err) => console.error(err),
    });
  }

  loadDepartments(): void {
    this.departmentService.getDepartments(1, 100).subscribe({
      next: (res) => (this.departments = res.departments || []),
      error: (err) => console.error(err),
    });
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadUsers();
  }

  openAddForm(): void {
    this.isEdit = false;
    this.userId = '';
    this.name = '';
    this.email = '';
    this.password = '';
    this.role = 'student';
    this.departmentId = '';
    this.regNo = '';
    this.phone = '';
    this.semester = 1;
    this.showForm = true;
  }

  openEditForm(u: any): void {
    this.isEdit = true;
    this.userId = u._id;
    this.name = u.name;
    this.email = u.email;
    this.password = '';
    this.role = u.role;
    this.departmentId = u.department?._id || u.department || '';
    this.regNo = u.regNo || '';
    this.phone = u.phone || '';
    this.semester = u.semester || 1;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
  }

  saveUser(): void {
    if (!this.name.trim() || !this.email.trim() || (!this.isEdit && !this.password)) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Required Fields',
        text: 'Name, email, and password are required',
      });
      return;
    }

    const payload: any = {
      name: this.name.trim(),
      email: this.email.trim(),
      role: this.role,
      department: this.departmentId || null,
      regNo: this.regNo.trim(),
      phone: this.phone.trim(),
      semester: this.semester,
    };

    if (this.password) {
      payload.password = this.password;
    }

    if (this.isEdit) {
      this.userService.updateUser(this.userId, payload).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Updated',
            text: 'User profile updated successfully',
            timer: 1500,
            showConfirmButton: false,
          });
          this.closeForm();
          this.loadUsers();
        },
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: err.error?.message || 'Could not update user',
          });
        },
      });
    } else {
      this.userService.createUser(payload).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Created',
            text: 'New user created successfully',
            timer: 1500,
            showConfirmButton: false,
          });
          this.closeForm();
          this.loadUsers();
        },
        error: (err) => {
          Swal.fire({
            icon: 'error',
            title: 'Creation Failed',
            text: err.error?.message || 'Could not create user',
          });
        },
      });
    }
  }

  deleteUser(id: string): void {
    Swal.fire({
      title: 'Delete User?',
      text: 'Are you sure you want to delete this user account?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Yes, delete',
    }).then((res) => {
      if (res.isConfirmed) {
        this.userService.deleteUser(id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Deleted',
              timer: 1500,
              showConfirmButton: false,
            });
            this.loadUsers();
          },
          error: (err) => {
            Swal.fire({
              icon: 'error',
              title: 'Error',
              text: err.error?.message || 'Could not delete user',
            });
          },
        });
      }
    });
  }

  exportToExcel(): void {
    const data = this.users.map((u) => ({
      Name: u.name,
      Email: u.email,
      Role: u.role,
      Department: u.department ? u.department.name : 'None',
      RegNo: u.regNo || '',
      Phone: u.phone || '',
      Semester: u.semester || '',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Users');
    XLSX.writeFile(wb, 'campuscore_users.xlsx');
  }
}
