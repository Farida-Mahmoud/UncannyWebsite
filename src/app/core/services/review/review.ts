import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../config/api';
import { map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly baseUrl = API_BASE_URL;

  constructor(private http: HttpClient) {}

  // GET /reviews?product=...
  list(productId: string) {
    const id = encodeURIComponent(productId);
    return this.http.get<any>(`${this.baseUrl}/reviews?product=${id}`).pipe(
      map((res) => Array.isArray(res) ? res : (res?.data ?? []))
    );
  }

  // POST /reviews
  create(payload: { product: string; rating: number; comment: string; name?: string }) {
    return this.http.post<any>(`${this.baseUrl}/reviews`, payload);
  }

  // DELETE /reviews/:id (admin)
  delete(id: string) {
    return this.http.delete<any>(`${this.baseUrl}/reviews/${id}`);
  }
}
