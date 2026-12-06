import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-faculty-subjects',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './subjects.component.html',
  styleUrl: './subjects.component.scss',
})
export class FacultySubjectsComponent implements OnInit {
  subjects: any[] = [];
  loading = true;

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.userService.getMyFacultySubjects().subscribe({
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
}
