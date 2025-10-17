import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { API_BASE_URL } from '../../config/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userKeys = ['user','current_user','profile','auth_user'];
  private readonly tokenKeys = ['auth_token','access_token','refresh_token','id_token'];
  private guest = signal<boolean>(this.readGuest());
  private userState = signal<any | null>(this.readUser());

  isAuthenticated = computed(() => !!this.userState());
  isGuest = computed(() => this.guest());

  private readGuest(): boolean {
    try { return sessionStorage.getItem('guest_checkout') === '1'; } catch { return false; }
  }
  private persistGuest(v: boolean) { try { v ? sessionStorage.setItem('guest_checkout','1') : sessionStorage.removeItem('guest_checkout'); } catch {}
  }

  private readUser(): any | null {
    for (const k of this.userKeys) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const u = JSON.parse(raw);
        if (u && typeof u === 'object') return u;
      } catch {}
    }
    return null;
  }
  private writeUser(u: any | null, token?: string) {
    try {
      // Clear existing
      for (const k of [...this.userKeys, ...this.tokenKeys]) localStorage.removeItem(k);
      if (u) {
        localStorage.setItem('user', JSON.stringify(u));
        if (token) {
          localStorage.setItem('auth_token', token);
        }
      }
    } catch {}
  }

  getRole(): 'admin' | 'user' {
    const u = this.userState();
    if (u && (u.role === 'admin' || u.role === 'user')) return u.role;
    return 'user';
  }

  getUser(): any | null { return this.userState(); }

  login(email: string, password: string): Observable<boolean> {
    return this.http.post<{ success: boolean; data: { _id: string; name: string; email: string; role: 'admin'|'user'; token: string } }>(
      `${API_BASE_URL}/auth/login`,
      { email, password }
    ).pipe(
      map(res => {
        if (!res?.success || !res.data?.token) return false;
        const user = { _id: res.data._id, name: res.data.name, email: res.data.email, role: res.data.role };
        this.writeUser(user, res.data.token);
        this.userState.set(user);
        this.setGuest(false);
        return true;
      })
    );
  }

  signup(name: string, email: string, password: string, phone?: string, passwordConfirm?: string): Observable<boolean> {
    return this.http.post<{ success: boolean; data: { _id: string; name: string; email: string; role: 'admin'|'user'; token: string } }>(
      `${API_BASE_URL}/auth/register`,
      { name, email, password, phoneNumber: phone, passwordConfirm: passwordConfirm ?? password }
    ).pipe(
      map(res => {
        if (!res?.success || !res.data?.token) return false;
        const user = { _id: res.data._id, name: res.data.name, email: res.data.email, role: res.data.role };
        this.writeUser(user, res.data.token);
        this.userState.set(user);
        this.setGuest(false);
        return true;
      }),
      catchError(() => of(false))
    );
  }

  signOut() {
    try {
      for (const k of [...this.userKeys, ...this.tokenKeys]) localStorage.removeItem(k);
    } catch {}
    this.userState.set(null);
    this.setGuest(false);
  }

  setGuest(v: boolean) { this.guest.set(v); this.persistGuest(v); }

  constructor(private http: HttpClient) {}
}
