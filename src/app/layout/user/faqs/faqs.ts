import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FaqService } from '../../../core/services/faq/faq';

@Component({
  selector: 'app-faqs',
  standalone:true,
  imports: [CommonModule, FormsModule],
  templateUrl: './faqs.html',
  styleUrl: './faqs.css'
})
export class Faqs {
  items = signal<any[]>([]);
  loading = signal(false);
  submitting = signal(false);
  notice = signal<string>('');

  // form fields
  name = '';
  email = '';
  question = '';
  // spam honeypot (should stay empty)
  website = '';

  constructor(private faq: FaqService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.faq.list().subscribe({
      next: (res) => { this.items.set(res ?? []); this.loading.set(false); },
      error: (e) => { console.error(e); this.loading.set(false); }
    });
  }

  submit() {
    const q = (this.question || '').trim();
    // honeypot: if filled, quietly ignore
    if (this.website) { this.say(''); return; }
    if (q.length < 10) { this.say('Please enter a more detailed question (min 10 characters).'); return; }
    if (this.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) { this.say('Please enter a valid email.'); return; }
    this.submitting.set(true);
    this.faq.createPublic({ question: q, name: this.name || undefined, email: this.email || undefined }).subscribe({
      next: () => {
        this.say('Your question has been sent. Thank you!');
        this.question = '';
        this.name = '';
        this.email = '';
        this.submitting.set(false);
        this.load();
      },
      error: (e) => {
        console.error(e);
        this.say(e?.error?.message || 'Failed to submit your question. Please try again.');
        this.submitting.set(false);
      }
    });
  }

  private say(msg: string) {
    this.notice.set(msg);
    setTimeout(() => { if (this.notice() === msg) this.notice.set(''); }, 2000);
  }
}
