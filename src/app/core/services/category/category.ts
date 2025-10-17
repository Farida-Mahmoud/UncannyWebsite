import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { API_BASE_URL } from '../../config/api';
import { map, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private readonly baseUrl = API_BASE_URL;
  readonly changed$ = new Subject<void>();

  getAll(): Observable<any[]> {
    return this.http
      .get<{ success: boolean; data: any[] }>(`${this.baseUrl}/categories?_ts=${Date.now()}`)
      .pipe(
        map((res) => (res?.data ?? []).map((c: any) => ({ ...c, id: c?.id ?? c?._id })))
      );
  }

  create(data: any): Observable<any> {
    return this.http
      .post<{ success: boolean; data: any }>(`${this.baseUrl}/categories`, data)
      .pipe(
        map((res) => {
          const item = res?.data ?? res;
          return item ? { ...item, id: item?.id ?? item?._id } : item;
        }),
        tap(() => this.changed$.next())
      );
  }

  update(id: string, data: any): Observable<any> {
    return this.http
      .patch<{ success: boolean; data: any }>(`${this.baseUrl}/categories/${id}`, data)
      .pipe(
        map((res) => {
          const item = res?.data ?? res;
          return item ? { ...item, id: item?.id ?? item?._id } : item;
        }),
        tap(() => this.changed$.next())
      );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/categories/${id}`).pipe(
      tap(() => this.changed$.next())
    );
  }

  constructor(private http: HttpClient) {}
}
