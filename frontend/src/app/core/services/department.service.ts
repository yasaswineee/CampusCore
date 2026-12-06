import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DepartmentService {
  private apiUrl = 'http://localhost:5000/api/departments';

  constructor(private http: HttpClient) {}

  getDepartments(page: number = 1, limit: number = 10, search: string = ''): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`
    );
  }

  getDepartmentById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createDepartment(data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  updateDepartment(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, data);
  }

  deleteDepartment(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
