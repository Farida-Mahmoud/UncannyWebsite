import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { API_BASE_URL } from '../../config/api';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class SubcategoryService {
  private readonly baseUrl = API_BASE_URL;
  readonly changed$ = new Subject<void>();

  getAll(): Observable<any[]> {
    return this.http
      .get<{ success: boolean; data: any[] }>(`${this.baseUrl}/subcategories`)
      .pipe(map((res) => res?.data ?? []));
  }

  // GET /subcategories?categoryId=...
  getByCategory(categoryId: string): Observable<any[]> {
    const id = encodeURIComponent(categoryId || '');
    return this.http
      .get<{ success: boolean; data: any[] }>(`${this.baseUrl}/subcategories?category=${id}`)
      .pipe(map((res) => res?.data ?? []));
  }

  create(data: any): Observable<any> {
    const payload = { ...data };
    if (payload.categoryId && !payload.category) {
      payload.category = payload.categoryId;
      delete payload.categoryId;
    }
    return this.http.post<any>(`${this.baseUrl}/subcategories`, payload).pipe(map((x) => { this.changed$.next(); return x; }));
  }

  update(id: string, data: any): Observable<any> {
    const payload = { ...data };
    if (payload.categoryId && !payload.category) {
      payload.category = payload.categoryId;
      delete payload.categoryId;
    }
    return this.http.patch<any>(`${this.baseUrl}/subcategories/${id}`, payload).pipe(map((x) => { this.changed$.next(); return x; }));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/subcategories/${id}`).pipe(map((x) => { this.changed$.next(); return x as any; }));
  }

  constructor(private http: HttpClient) {}
}
