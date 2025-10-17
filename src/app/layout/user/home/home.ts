import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../../core/services/category/category';
import { TestimonialsService } from '../../../core/services/testimonials/testimonials';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';
import { ProductService } from '../../../core/services/product/product';

@Component({
  selector: 'app-home',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {
  categories = signal<any[]>([]);
  testimonials = signal<any[]>([]);
  loading = signal(false);
  notice = signal<string>('');

  // Search
  searchTerm = '';
  searching = signal(false);
  results = signal<{ categories: any[]; subcategories: any[]; products: any[] }>({ categories: [], subcategories: [], products: [] });

  constructor(
    private categoriesSvc: CategoryService,
    private testimonialsSvc: TestimonialsService,
    private subcategoriesSvc: SubcategoryService,
    private productsSvc: ProductService,
  ) {
    this.load();
  }

  load() {
    this.loading.set(true);
    // Load categories
    this.categoriesSvc.getAll().subscribe({
      next: (res) => this.categories.set(res ?? []),
      error: (e) => console.error('Categories load error', e)
    });
    // Load testimonials (best-effort)
    this.testimonialsSvc.getAll().subscribe({
      next: (res) => this.testimonials.set(res ?? []),
      error: (e) => console.error('Testimonials load error', e),
      complete: () => this.loading.set(false)
    });
  }

  onSearchInput(term: string) {
    this.searchTerm = term;
    const q = term.trim();
    if (q.length < 2) { this.results.set({ categories: [], subcategories: [], products: [] }); return; }
    this.searching.set(true);
    // Categories
    this.categoriesSvc.getAll().subscribe({
      next: (res) => {
        const cats = (res ?? []).filter((c: any) => (c.name || c.slug || '').toLowerCase().includes(q.toLowerCase())).slice(0, 5);
        this.results.set({ ...this.results(), categories: cats });
      },
      error: () => this.say('Failed to search categories')
    });
    // Subcategories
    this.subcategoriesSvc.getAll().subscribe({
      next: (res) => {
        const subs = (res ?? []).filter((s: any) => (s.name || s.slug || '').toLowerCase().includes(q.toLowerCase())).slice(0, 5);
        this.results.set({ ...this.results(), subcategories: subs });
      },
      error: () => this.say('Failed to search subcategories')
    });
    // Products (best-effort; backend filter by name if supported)
    this.productsSvc.getAll({ page: 1, pageSize: 5, name: q }).subscribe({
      next: (res) => this.results.set({ ...this.results(), products: res?.items ?? [] }),
      error: () => this.say('Failed to search products'),
      complete: () => this.searching.set(false)
    });
  }

  private say(msg: string) {
    if (!msg) return;
    this.notice.set(msg);
    setTimeout(() => { if (this.notice() === msg) this.notice.set(''); }, 1500);
  }
}
