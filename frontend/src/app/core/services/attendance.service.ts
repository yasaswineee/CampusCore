import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AttendanceService {
  private apiUrl = 'http://localhost:5000/api/attendance';

  constructor(private http: HttpClient) {}

  // Faculty operations
  markAttendance(data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  markBatchAttendance(data: { subject: string; date: string; records: any[] }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/batch`, data);
  }

  getFacultyAttendance(params: any = {}): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/faculty`, { params });
  }

  // Student operations
  getMyAttendance(params: any = {}): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/my`, { params });
  }

  getStudentSummary(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/student/summary`);
  }

  getStudentSubjects(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/student/subjects`);
  }

  getStudentLowAttendance(minimum: number = 75): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/student/low-attendance?minimum=${minimum}`);
  }

  // HOD operations
  getHodAttendance(params: any = {}): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/hod`, { params });
  }

  getHodSummary(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/hod/summary`);
  }

  getHodLowAttendance(minimum: number = 75, all: boolean = false): Observable<any> {
    const query = all ? 'all=true' : `minimum=${minimum}`;
    return this.http.get<any>(`${this.apiUrl}/hod/low-attendance?${query}`);
  }

  // Admin operations
  getAdminAttendance(params: any = {}): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin`, { params });
  }

  getAdminSummary(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin/summary`);
  }

  getAdminDepartmentsSummary(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin/departments`);
  }
}
