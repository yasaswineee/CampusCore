import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SubjectService {
  private apiUrl = 'http://localhost:5000/api/subjects';

  constructor(private http: HttpClient) {}

  getSubjects(
    page: number = 1,
    limit: number = 10,
    search: string = '',
    department: string = ''
  ): Observable<any> {
    let url = `${this.apiUrl}?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`;
    if (department) {
      url += `&department=${department}`;
    }
    return this.http.get<any>(url);
  }

  getSubjectById(id: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createSubject(data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  updateSubject(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, data);
  }

  deleteSubject(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
