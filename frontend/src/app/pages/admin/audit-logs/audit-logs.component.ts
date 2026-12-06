import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-admin-audit-logs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './audit-logs.component.html',
  styleUrl: './audit-logs.component.scss',
})
export class AdminAuditLogsComponent implements OnInit {
  logs: any[] = [];
  currentPage = 1;
  totalPages = 1;
  totalItems = 0;
  limit = 20;

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.userService
      .getAuditLogs({ page: this.currentPage, limit: this.limit })
      .subscribe({
        next: (res) => {
          this.logs = res.logs || [];
          if (res.pagination) {
            this.currentPage = res.pagination.currentPage;
            this.totalPages = res.pagination.totalPages;
            this.totalItems = res.pagination.totalItems;
          }
        },
        error: (err) => console.error(err),
      });
  }
}
