import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-hod-faculty',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './faculty.component.html',
  styleUrl: './faculty.component.scss',
})
export class HodFacultyComponent implements OnInit {
  facultyList: any[] = [];
  loading = true;

  constructor(
    private authService: AuthService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    const user = this.authService.getUser();
    const deptId = user?.department?._id || user?.department;
    if (deptId) {
      this.userService.getDepartmentFaculty(deptId).subscribe({
        next: (res) => {
          this.facultyList = res.faculty || [];
          this.loading = false;
        },
        error: (err) => {
          console.error(err);
          this.loading = false;
        },
      });
    }
  }
}
