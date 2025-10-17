import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TestimonialsService } from '../../../core/services/testimonials/testimonials';

@Component({
  selector: 'app-testimonials',
  standalone:true,
  imports: [CommonModule, FormsModule],
  templateUrl: './testimonials.html',
  styleUrl: './testimonials.css'
})
export class Testimonials {
  items = signal<any[]>([]);
  loading = signal(false);
  error = signal('');
  name = '';
  message = '';
  rating: number | null = null;
  submitting = signal(false);

  constructor(private api: TestimonialsService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.getAll().subscribe({
      next: (res) => {
        const list = (res ?? []).slice().sort((a: any, b: any) => new Date(b.createdAt ?? b.date ?? 0).getTime() - new Date(a.createdAt ?? a.date ?? 0).getTime());
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); }
    });
  }

  submit() {
    this.error.set('');
    if (!this.name || !this.message) { this.error.set('Please fill your name and message.'); return; }
    this.submitting.set(true);
    this.api.create({ name: this.name, message: this.message, rating: this.rating ?? undefined }).subscribe({
      next: () => {
        this.name = '';
        this.message = '';
        this.rating = null;
        this.submitting.set(false);
        this.load();
      },
      error: (e) => { this.error.set(e?.error?.message || 'Failed to submit testimonial'); this.submitting.set(false); }
    });
  }
}
