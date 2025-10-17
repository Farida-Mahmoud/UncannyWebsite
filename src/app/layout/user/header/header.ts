import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart/cart';
import { AuthService } from '../../../core/services/auth/auth';
import { CategoryService } from '../../../core/services/category/category';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';

@Component({
  selector: 'app-header',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  categories = signal<any[]>([]);
  subcategoriesByCategory = signal<Record<string, any[]>>({});

  constructor(
    public cart: CartService,
    public auth: AuthService,
    private categoriesSvc: CategoryService,
    private subcategoriesSvc: SubcategoryService,
  ) {
    this.loadCategories();
    this.loadSubcategories();
  }

  private loadCategories() {
    this.categoriesSvc.getAll().subscribe({
      next: (res) => this.categories.set(res ?? []),
      error: (e) => console.error('Header categories load error', e)
    });
  }

  private loadSubcategories() {
    this.subcategoriesSvc.getAll().subscribe({
      next: (arr) => {
        const byCat: Record<string, any[]> = {};
        for (const s of (arr || [])) {
          const catId = (s as any)?.categoryId ?? (typeof (s as any)?.category === 'object' ? (s as any)?.category?._id : (s as any)?.category);
          if (!catId) continue;
          byCat[catId] = byCat[catId] || [];
          byCat[catId].push({ ...s, id: (s as any)?.id ?? (s as any)?._id });
        }
        this.subcategoriesByCategory.set(byCat);
      },
      error: (e) => console.error('Header subcategories load error', e)
    });
  }
}
