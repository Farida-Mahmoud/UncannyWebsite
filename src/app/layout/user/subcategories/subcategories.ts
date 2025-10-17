import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';
import { CategoryService } from '../../../core/services/category/category';

@Component({
  selector: 'app-subcategories',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './subcategories.html',
  styleUrl: './subcategories.css'
})
export class Subcategories {
  loading = signal(false);
  // a list of subcategories with category info
  items = signal<Array<{ id: string; name: string; categoryId?: string; categoryName?: string }>>([]);
  groups = computed(() => {
    const byCat = new Map<string, { categoryId?: string; categoryName: string; items: Array<{ id: string; name: string; categoryId?: string; categoryName?: string }> }>();
    for (const s of this.items()) {
      const key = (s.categoryName || 'Uncategorized') + '|' + (s.categoryId || '');
      if (!byCat.has(key)) byCat.set(key, { categoryId: s.categoryId, categoryName: s.categoryName || 'Uncategorized', items: [] });
      byCat.get(key)!.items.push(s);
    }
    return Array.from(byCat.values());
  });

  constructor(private subcats: SubcategoryService, private cats: CategoryService) {
    this.load();
  }

  private load() {
    this.loading.set(true);
    let catMap = new Map<string, any>();
    this.cats.getAll().subscribe({
      next: (cats) => {
        const list = Array.isArray(cats) ? cats : [];
        for (const c of list) {
          const id = c?.id ?? c?._id ?? c?.categoryId;
          if (id) catMap.set(String(id), c);
        }
        this.fetchSubcats(catMap);
      },
      error: () => this.fetchSubcats(catMap)
    });
  }

  private fetchSubcats(catMap: Map<string, any>) {
    this.subcats.getAll().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : [];
        const mapped = list.map((s: any) => {
          const id = s?.id ?? s?._id ?? s?.subcategoryId ?? '';
          const name = s?.name ?? s?.title ?? 'Subcategory';
          const categoryId = s?.categoryId ?? s?.category?._id ?? s?.category?.id ?? s?.category ?? undefined;
          const c = categoryId ? catMap.get(String(categoryId)) : undefined;
          const categoryName = c ? (c.name ?? c.title ?? 'Category') : undefined;
          return { id: String(id), name: String(name), categoryId: categoryId ? String(categoryId) : undefined, categoryName };
        });
        this.items.set(mapped);
        this.loading.set(false);
      },
      error: () => { this.items.set([]); this.loading.set(false); }
    });
  }
}
