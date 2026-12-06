import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { SubjectService } from '../../../core/services/subject.service';

@Component({
  selector: 'app-hod-subjects',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subjects.component.html',
  styleUrl: './subjects.component.scss',
})
export class HodSubjectsComponent implements OnInit {
  subjects: any[] = [];
  loading = true;

  constructor(
    private authService: AuthService,
    private subjectService: SubjectService
  ) {}

  ngOnInit(): void {
    const user = this.authService.getUser();
    const deptId = user?.department?._id || user?.department;
    if (deptId) {
      this.subjectService.getSubjects(1, 100, '', deptId).subscribe({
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
}
