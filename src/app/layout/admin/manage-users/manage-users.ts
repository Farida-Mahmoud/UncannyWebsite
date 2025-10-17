import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserService } from '../../../core/services/user/user';

@Component({
  selector: 'app-manage-users',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './manage-users.html',
  styleUrls: ['./manage-users.css']
})
export class ManageUsers {
  items = signal<any[]>([]);
  loading = signal(false);
  page = signal(1);
  pageSize = signal(10);

  // Keep local toggle state for password visibility per user id
  private shownPwd = new Set<string>();

  constructor(private users: UserService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.users.getAll().subscribe({
      next: (res) => {
        this.items.set(res ?? []);
        // Clamp page in case list shrank
        const totalPages = this.totalPages();
        if (this.page() > totalPages) this.page.set(totalPages);
        this.loading.set(false);
      },
      error: (e) => { console.error(e); this.loading.set(false); }
    });
  }

  remove(id: string) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    this.loading.set(true);
    this.users.delete(id).subscribe({
      next: () => { this.toast('User deleted'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to delete', 'error'); this.loading.set(false); }
    });
  }

  setRole(id: string, role: 'user' | 'admin') {
    this.loading.set(true);
    this.users.updateRole(id, role).subscribe({
      next: () => { this.toast('Role updated'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to update role', 'error'); this.loading.set(false); }
    });
  }

  setBanned(id: string, banned: boolean) {
    this.loading.set(true);
    this.users.updateBan(id, banned).subscribe({
      next: () => { this.toast(banned ? 'User banned' : 'User unbanned'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to update ban', 'error'); this.loading.set(false); }
    });
  }

  setActive(id: string, active: boolean) {
    this.loading.set(true);
    this.users.updateActive(id, active).subscribe({
      next: () => { this.toast(active ? 'User activated' : 'User deactivated'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to update active status', 'error'); this.loading.set(false); }
    });
  }

  togglePwd(id?: string) {
    if (!id) return;
    if (this.shownPwd.has(id)) this.shownPwd.delete(id); else this.shownPwd.add(id);
  }

  isPwdShown(u: any): boolean { const id = u?.id || u?._id; return !!id && this.shownPwd.has(id); }
  ordersCount(u: any): number { return (u?.ordersCount ?? u?.orders?.length ?? 0) as number; }

  // Pagination helpers
  totalItems(): number { return this.items().length; }
  totalPages(): number { return Math.max(1, Math.ceil(this.totalItems() / this.pageSize())); }
  itemsPaged(): any[] {
    const p = this.page();
    const ps = this.pageSize();
    const start = (p - 1) * ps;
    return this.items().slice(start, start + ps);
  }
  nextPage() { if (this.page() < this.totalPages()) this.page.set(this.page() + 1); }
  prevPage() { if (this.page() > 1) this.page.set(this.page() - 1); }
  setPageSize(ps: number) { const n = Math.max(1, Number(ps) || 10); this.pageSize.set(n); this.page.set(1); }
  setPage(p: number) { const tp = this.totalPages(); this.page.set(Math.min(tp, Math.max(1, Math.trunc(Number(p) || 1)))); }

  private toast(msg: string, type: 'success' | 'error' = 'success') {
    if (type === 'success') console.log('✅', msg); else console.error(msg);
  }
}
