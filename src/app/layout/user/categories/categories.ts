import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../../core/services/category/category';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';

@Component({
  selector: 'app-categories',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class Categories {
  items = signal<any[]>([]);
  loading = signal(false);
  subsByCat = signal<Record<string, any[]>>({});

  constructor(private categoriesSvc: CategoryService, private subcategoriesSvc: SubcategoryService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.categoriesSvc.getAll().subscribe({
      next: (res) => {
        const cats = res ?? [];
        this.items.set(cats);
        this.loading.set(false);
        // For each category, fetch subcategories from backend using categoryId
        for (const c of cats) {
          const id = this.catId(c);
          if (!id) continue;
          this.subcategoriesSvc.getByCategory(id).subscribe({
            next: (subs) => {
              const current = this.subsByCat();
              this.subsByCat.set({ ...current, [id]: subs ?? [] });
            },
            error: (e) => console.error('Failed to load subcategories for category', id, e)
          });
        }
      },
      error: (e) => { console.error(e); this.loading.set(false); }
    });
  }

  private catId(c: any): string { return c?.id ?? c?._id ?? c?.categoryId ?? ''; }
  subsFor(c: any): any[] {
    const id = this.catId(c);
    if (!id) return [];
    const map = this.subsByCat();
    return map[id] || [];
  }
}
