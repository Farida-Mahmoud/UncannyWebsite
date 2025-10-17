import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../config/api';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly baseUrl = API_BASE_URL;

  getAll(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/users`);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/users/${id}`);
  }

  updateRole(id: string, role: 'user' | 'admin'): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/users/${id}`, { role });
  }

  updateBan(id: string, banned: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/users/${id}`, { banned });
  }

  updateActive(id: string, active: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/users/${id}`, { active });
  }

  patch(id: string, payload: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/users/${id}`, payload);
  }

  constructor(private http: HttpClient) {}
}
