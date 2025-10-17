import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../config/api';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class FaqService {
  private readonly baseUrl = API_BASE_URL;

  constructor(private http: HttpClient) {}

  // Get list of FAQs
  list() {
    return this.http.get<any[]>(`${this.baseUrl}/faqs`).pipe(
      map(arr => (Array.isArray(arr) ? arr : [])
        .map((o: any) => ({ ...o, id: o?.id ?? o?._id })))
    );
  }

  // Delete FAQ by id
  delete(id: string) {
    return this.http.delete<void>(`${this.baseUrl}/faqs/${id}`);
  }

  // Create a question from user (public submit)
  createPublic(payload: { question: string; name?: string; email?: string }) {
    return this.http.post<any>(`${this.baseUrl}/faqs/submit`, payload);
  }

  // Create FAQ as admin (question with optional answer and order)
  createAdmin(payload: { question: string; answer?: string; order?: number }) {
    return this.http.post<any>(`${this.baseUrl}/faqs`, payload);
  }

  // Update/answer an FAQ (admin)
  update(id: string, payload: { answer?: string; question?: string }) {
    return this.http.patch<any>(`${this.baseUrl}/faqs/${id}`, payload);
  }
}
