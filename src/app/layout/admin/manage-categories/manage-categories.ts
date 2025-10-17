import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../../core/services/category/category';

@Component({
  selector: 'app-manage-categories',
  standalone:true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './manage-categories.html',
  styleUrls: ['./manage-categories.css']
})
export class ManageCategories {
  items = signal<CategoryItem[]>([]);
  loading = signal(false);

  constructor(private categories: CategoryService) {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.categories.getAll().subscribe({
      next: (res: CategoryItem[]) => {
        this.items.set(res ?? []);
        this.loading.set(false);
      },
      error: (err: any) => {
        console.error('Error loading categories:', err);
        this.loading.set(false);
      }
    });
  }

  add(data: CategoryItem) {
    this.loading.set(true);
    this.categories.create(data).subscribe({
      next: () => {
        this.showToast('Category created', 'success');
        this.load();
      },
      error: (err: any) => {
        console.error('Error creating category:', err);
        this.showToast(err.error?.message || 'Failed to create category', 'error');
        this.loading.set(false);
      }
    });
  }

  update(id: string, data: Partial<CategoryItem>) {
    this.loading.set(true);
    this.categories.update(id, data).subscribe({
      next: () => {
        this.showToast('Category updated', 'success');
        this.load();
      },
      error: (err: any) => {
        console.error('Error updating category:', err);
        this.showToast(err.error?.message || 'Failed to update category', 'error');
        this.loading.set(false);
      }
    });
  }

  remove(id: string) {
    if (!confirm('Are you sure you want to delete this category?')) return;

    this.loading.set(true);
    this.categories.delete(id).subscribe({
      next: () => {
        this.showToast('Category deleted', 'success');
        this.load();
      },
      error: (err: any) => {
        console.error('Error deleting category:', err);
        this.showToast(err.error?.message || 'Failed to delete category', 'error');
        this.loading.set(false);
      }
    });
  }

  private showToast(message: string, type: 'success' | 'error' = 'success') {
    if (type === 'success') console.log('✅', message);
    else console.error('Error', message);
  }
}

type CategoryItem = {
  id?: string;
  name?: string;
  slug?: string;
};
