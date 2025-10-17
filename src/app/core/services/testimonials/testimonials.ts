import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { API_BASE_URL } from '../../config/api';
import { catchError, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class TestimonialsService {
  private readonly baseUrl = API_BASE_URL;

  getAll(): Observable<any[]> {
    return this.http
      .get<any>(`${this.baseUrl}/testimonials`)
      .pipe(
        map((res) => Array.isArray(res) ? res : (res?.data ?? [])),
        catchError(() => of([]))
      );
  }

  getByProduct(productId: string): Observable<any[]> {
    return this.http
      .get<any>(`${this.baseUrl}/testimonials`, { params: { product: productId, isActive: 'true' } as any })
      .pipe(
        map((res) => Array.isArray(res) ? res : (res?.data ?? [])),
        catchError(() => of([]))
      );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/testimonials/${id}`);
  }

  create(payload: { name: string; message: string; rating?: number; product?: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/testimonials`, payload);
  }

  constructor(private http: HttpClient) {}
}
