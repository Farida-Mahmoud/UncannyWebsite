import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FaqService } from '../../../core/services/faq/faq';
import { FormsModule } from '@angular/forms';

type FaqItem = {
  id: string;
  question?: string;
  answer?: string;
  createdAt?: string;
  updatedAt?: string;
};

@Component({
  selector: 'app-manage-faqs',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './manage-faqs.html',
  styleUrls: ['./manage-faqs.css']
})
export class Faqs {
  items = signal<FaqItem[]>([]);
  loading = signal(false);
  edits = signal<Record<string, string | undefined>>({});
  newQuestion = '';
  newAnswer = '';
  newOrder: number | null = null;

  constructor(private faq: FaqService) {
    this.load();
  }

  create() {
    const question = (this.newQuestion || '').trim();
    const answer = (this.newAnswer || '').trim();
    const order = this.newOrder != null ? Number(this.newOrder) : undefined;
    if (!question) { this.showToast('Question is required', 'error'); return; }
    this.loading.set(true);
    this.faq.createAdmin({ question, answer: answer || undefined, order }).subscribe({
      next: () => {
        this.showToast('FAQ created', 'success');
        this.newQuestion = '';
        this.newAnswer = '';
        this.newOrder = null;
        this.load();
      },
      error: (err: any) => {
        console.error('Error creating FAQ:', err);
        this.showToast(err?.error?.message || 'Failed to create FAQ', 'error');
        this.loading.set(false);
      }
    });
  }

  setEdit(id: string, value: string) {
    this.edits.set({ ...this.edits(), [id]: value });
  }

  saveAnswer(id: string) {
    const answer = (this.edits()[id] ?? '').trim();
    this.loading.set(true);
    this.faq.update(id, { answer }).subscribe({
      next: () => {
        this.showToast('FAQ updated', 'success');
        this.load();
      },
      error: (err: any) => {
        console.error('Error updating FAQ:', err);
        this.showToast(err.error?.message || 'Failed to update FAQ', 'error');
        this.loading.set(false);
      }
    });
  }

  load() {
    this.loading.set(true);
    this.faq.list().subscribe({
      next: (res: FaqItem[]) => {
        const arr = (res ?? []).map((o: any) => ({
          id: o?.id ?? o?._id,
          question: o?.question,
          answer: o?.answer,
          createdAt: o?.createdAt,
          updatedAt: o?.updatedAt,
        }));
        this.items.set(arr);
        this.loading.set(false);
      },
      error: (err: any) => {
        console.error('Error loading FAQs:', err);
        this.loading.set(false);
      }
    });
  }

  remove(id: string) {
    if (!confirm('Are you sure you want to delete this FAQ?')) return;

    this.loading.set(true);
    this.faq.delete(id).subscribe({
      next: () => {
        this.showToast('FAQ deleted successfully!', 'success');
        this.load();
      },
      error: (err: any) => {
        console.error('Error deleting FAQ:', err);
        this.showToast(
          err.error?.message || 'Failed to delete FAQ. Please try again.',
          'error'
        );
        this.loading.set(false);
      }
    });
  }

  private showToast(message: string, type: 'success' | 'error' = 'success') {
    if (type === 'success') console.log('✅', message);
    else console.error('Error', message);
  }
}
