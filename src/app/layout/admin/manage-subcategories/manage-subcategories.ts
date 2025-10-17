import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';
import { CategoryService } from '../../../core/services/category/category';

@Component({
  selector: 'app-manage-subcategories',
  standalone:true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './manage-subcategories.html',
  styleUrls: ['./manage-subcategories.css']
})
export class ManageSubcategories {
  items = signal<SubcategoryItem[]>([]);
  loading = signal(false);
  categories = signal<CategoryItem[]>([]);

  constructor(private subcategories: SubcategoryService, private categoriesSvc: CategoryService) {
    this.load();
    this.loadCategories();
  }

  load() {
    this.loading.set(true);
    this.subcategories.getAll().subscribe({
      next: (res: any[]) => {
        const normalized = (res ?? []).map((s: any) => ({
          id: s?.id ?? s?._id,
          name: s?.name,
          slug: s?.slug,
          categoryId: s?.categoryId ?? (typeof s?.category === 'object' ? (s?.category?._id) : s?.category) ?? ''
        })) as SubcategoryItem[];
        this.items.set(normalized);
        this.loading.set(false);
      },
      error: (err: any) => {
        console.error('Error loading subcategories:', err);
        this.loading.set(false);
      }
    });
  }

  add(data: SubcategoryItem) {
    this.loading.set(true);
    this.subcategories.create(data).subscribe({
      next: () => { this.showToast('Subcategory created', 'success'); this.load(); },
      error: (err: any) => { console.error('Error creating subcategory:', err); this.showToast(err.error?.message || 'Failed to create subcategory', 'error'); this.loading.set(false); }
    });
  }

  update(id: string, data: Partial<SubcategoryItem>) {
    this.loading.set(true);
    this.subcategories.update(id, data).subscribe({
      next: () => { this.showToast('Subcategory updated', 'success'); this.load(); },
      error: (err: any) => { console.error('Error updating subcategory:', err); this.showToast(err.error?.message || 'Failed to update subcategory', 'error'); this.loading.set(false); }
    });
  }

  remove(id: string) {
    if (!confirm('Are you sure you want to delete this subcategory?')) return;
    this.loading.set(true);
    this.subcategories.delete(id).subscribe({
      next: () => { this.showToast('Subcategory deleted', 'success'); this.load(); },
      error: (err: any) => { console.error('Error deleting subcategory:', err); this.showToast(err.error?.message || 'Failed to delete subcategory', 'error'); this.loading.set(false); }
    });
  }

  private showToast(message: string, type: 'success' | 'error' = 'success') {
    if (type === 'success') console.log('✅', message);
    else console.error('Error', message);
  }

  private loadCategories() {
    this.categoriesSvc.getAll().subscribe({
      next: (res: any[]) => { this.categories.set(res ?? []); },
      error: (err: any) => { console.error('Error loading categories:', err); }
    });
  }

  getCategoryName(id?: string): string {
    if (!id) return '';
    const c = this.categories().find(x => (x.id || x._id) === id);
    return c?.name || c?.slug || '';
  }
}

type SubcategoryItem = {
  id?: string;
  name?: string;
  slug?: string;
  categoryId?: string;
};

type CategoryItem = { id?: string; _id?: string; name?: string; slug?: string };
