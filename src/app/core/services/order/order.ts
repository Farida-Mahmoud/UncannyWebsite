import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, Subject } from 'rxjs';
import { API_BASE_URL } from '../../config/api';
import { catchError, map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly baseUrl = API_BASE_URL;
  readonly changed$ = new Subject<void>();

  // GET /orders/me (authenticated user's orders)
  getMine(): Observable<any[]> {
    const url = `${this.baseUrl}/orders/me?_ts=${Date.now()}`;
    return this.http
      .get<any>(url, { headers: { 'Cache-Control': 'no-cache' } })
      .pipe(
        map((res) => Array.isArray(res) ? res : (res?.data ?? res?.items ?? [])),
        (source) => source.pipe(
          catchError(() => this.fallbackLookup()),
          map((arr: any[]) => {
            if (Array.isArray(arr) && arr.length > 0) return arr;

            return arr as any;
          })
        ),
        catchError(() => of([]))
      );
  }

  private fallbackLookup(): Observable<any[]> {
    let email: string | null = null;
    let phone: string | null = null;
    try { email = sessionStorage.getItem('guest_email'); } catch {}
    try { phone = sessionStorage.getItem('guest_phone'); } catch {}
    if (!email && !phone) return of([]);
    return this.lookup({ email: email || undefined, phone: phone || undefined });
  }

  // GET /orders with pagination and sorting
  getAll(query?: {
    page?: number;
    pageSize?: number;
    sortBy?: 'date' | 'total' | 'status';
    sortDir?: 'asc' | 'desc';
    status?: string;
  }): Observable<{ items: any[]; total: number; page: number; pageSize: number }> {
    const params = new URLSearchParams();
    if (query?.page != null) params.set('page', String(query.page));
    if (query?.pageSize != null) params.set('pageSize', String(query.pageSize));
    if (query?.sortBy) params.set('sortBy', query.sortBy);
    if (query?.sortDir) params.set('sortDir', query.sortDir);
    if (query?.status) params.set('status', query.status);
    params.set('_ts', String(Date.now()));
    const qs = params.toString();
    return this.http.get<any>(
      `${this.baseUrl}/orders${qs ? `?${qs}` : ''}`
    ).pipe(
      map((res) => {
        const items = Array.isArray(res)
          ? res
          : (res?.items ?? res?.data ?? []);
        const total = typeof res?.total === 'number' ? res.total : items.length;
        const page = typeof res?.page === 'number' ? res.page : 1;
        const pageSize = typeof res?.pageSize === 'number' ? res.pageSize : items.length;
        return { items, total, page, pageSize };
      }),
      catchError(() => of({ items: [], total: 0, page: 1, pageSize: 0 }))
    );
  }

  // GET /orders/:id
  getById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/orders/${id}`);
  }

  // POST /orders
  create(payload: {
    items: Array<{ product: string; qty: number; price: number; size?: string | null }>;
    paymentMethod: 'cash' | 'card';
    name: string;
    email: string;
    phoneNumber: string;
    address: string;
    country: string;
    city: string;
    area: string;
    postalCode: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/orders`, payload).pipe(
      map((res) => {
        const data = res?.data ?? res;
        try { this.changed$.next(); } catch {}
        return data;
      })
    );
  }

  // GET /orders/lookup?email=&phone=
  lookup(query: { email?: string; phone?: string }): Observable<any[]> {
    const params = new URLSearchParams();
    if (query.email) params.set('email', query.email);
    if (query.phone) params.set('phone', query.phone);
    const qs = params.toString();
    return this.http.get<any>(`${this.baseUrl}/orders/lookup${qs ? `?${qs}` : ''}`).pipe(
      map((res) => Array.isArray(res) ? res : (res?.data ?? res?.items ?? [])),
      catchError(() => of([]))
    );
  }

  // PATCH /orders/:id/status
  updateStatus(id: string, status: string): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/orders/${id}/status`, { status }).pipe(
      map((res) => { try { this.changed$.next(); } catch {}; return res; })
    );
  }

  // PATCH /orders/:id/cancel
  cancel(id: string, reason?: string): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/orders/${id}/cancel`, { reason: reason || '' }).pipe(
      map((res) => { try { this.changed$.next(); } catch {}; return res; })
    );
  }

  // DELETE /orders/:id
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/orders/${id}`).pipe(
      map((res) => { try { this.changed$.next(); } catch {}; return res as any; })
    );
  }

  constructor(private http: HttpClient) {}
}
