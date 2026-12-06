import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private apiUrl = 'http://localhost:5000/api/users';

  constructor(private http: HttpClient) {}

  getUsers(params: any = {}): Observable<any> {
    return this.http.get<any>(this.apiUrl, { params });
  }

  getUserById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createUser(data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  updateUser(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, data);
  }

  deleteUser(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  assignDepartment(id: string, department: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/department`, { department });
  }

  getDepartmentStudents(departmentId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/department/${departmentId}/students`);
  }

  getDepartmentFaculty(departmentId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/department/${departmentId}/faculty`);
  }

  getMyFacultySubjects(): Observable<any> {
    return this.http.get<any>('http://localhost:5000/api/faculty/me/subjects');
  }

  getMyStudentSubjects(): Observable<any> {
    return this.http.get<any>('http://localhost:5000/api/student/me/subjects');
  }

  getAuditLogs(params: any = {}): Observable<any> {
    return this.http.get<any>('http://localhost:5000/api/audit-logs', { params });
  }
}
