import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_BASE_URL } from '../../config/api';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly baseUrl = API_BASE_URL;

  // GET /products with optional pagination and filtering
  getAll(query?: {
    page?: number;
    pageSize?: number;
    sortBy?: 'date' | 'price' | 'name' | 'stock';
    sortDir?: 'asc' | 'desc';
    name?: string;
    category?: string;
    subcategory?: string;
    available?: string | boolean;
  }): Observable<{ items: any[]; total: number; page: number; pageSize: number }> {
    const params = new URLSearchParams();
    if (query?.page != null) params.set('page', String(query.page));
    if (query?.pageSize != null) params.set('limit', String(query.pageSize));
    if (query?.sortBy) {
      const map: Record<string, string> = { date: 'createdAt', price: 'price', name: 'title', stock: 'stock' } as const;
      const field = map[query.sortBy] || query.sortBy;
      const dir = (query.sortDir === 'asc' ? '' : '-') as '' | '-';
      params.set('sort', `${dir}${field}`);
    }
    if (query?.name) params.set('name', query.name);
    if (query?.category) params.set('category', query.category);
    if (query?.subcategory) params.set('subcategory', query.subcategory);
    if (query?.available !== undefined) params.set('isActive', String(query.available));
    
    params.set('_ts', String(Date.now()));
    const qs = params.toString();
    return this.http.get<any>(
      `${this.baseUrl}/products${qs ? `?${qs}` : ''}`
    ).pipe(
      map((res) => {
        const items = Array.isArray(res)
          ? res
          : (res?.items ?? res?.data ?? []);
        const total = typeof res?.total === 'number' ? res.total : items.length;
        const page = typeof res?.page === 'number' ? res.page : 1;
        const pageSize = typeof res?.pageSize === 'number' ? res.pageSize : (typeof res?.limit === 'number' ? res.limit : items.length);
        return { items, total, page, pageSize };
      })
    );
  }

  // GET /products/:id
  getById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/products/${id}`);
  }

  // POST /products
  create(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/products`, payload).pipe(
      map((res: any) => res?.data ?? res)
    );
  }

  // PATCH /products/:id
  update(id: string, payload: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/products/${id}`, payload).pipe(
      map((res: any) => res?.data ?? res)
    );
  }

  // PATCH /products/:id/availability
  toggleAvailability(id: string, available: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/products/${id}`, { isActive: !!available });
  }

  // DELETE /products/:id
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${id}`);
  }

  constructor(private http: HttpClient) {}
}
