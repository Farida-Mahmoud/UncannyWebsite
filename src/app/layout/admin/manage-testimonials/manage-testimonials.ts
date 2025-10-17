import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TestimonialsService } from '../../../core/services/testimonials/testimonials';

@Component({
  selector: 'app-manage-testimonials',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './manage-testimonials.html',
  styleUrls: ['./manage-testimonials.css']
})
export class ManageTestimonials {
  items = signal<any[]>([]);
  loading = signal(false);
  sortDir = signal<'asc' | 'desc'>('desc');

  constructor(private testimonials: TestimonialsService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.testimonials.getAll().subscribe({
      next: (res) => {
        const list = (res ?? []).slice().sort((a, b) => {
          const at = new Date(a.createdAt ?? a.date ?? 0).getTime();
          const bt = new Date(b.createdAt ?? b.date ?? 0).getTime();
          return this.sortDir() === 'asc' ? at - bt : bt - at;
        });
        this.items.set(list);
        this.loading.set(false);
      },
      error: (e) => { console.error(e); this.loading.set(false); }
    });
  }

  setSortDir(dir: 'asc' | 'desc') { this.sortDir.set(dir); this.load(); }

  remove(id: string) {
    if (!confirm('Delete this testimonial?')) return;
    this.loading.set(true);
    this.testimonials.delete(id).subscribe({
      next: () => { this.toast('Testimonial deleted'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to delete', 'error'); this.loading.set(false); }
    });
  }

  private toast(m: string, t: 'success' | 'error' = 'success') {
    if (t === 'success') console.log('✅', m); else console.error(m);
  }
}
