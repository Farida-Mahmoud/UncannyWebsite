import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartService } from '../../../core/services/cart/cart';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product/product';
import { signal } from '@angular/core';

@Component({
  selector: 'app-products',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './products.html',
  styleUrls: ['./products.css']
})
export class Products {
  products = signal<any[]>([]);
  loading = signal(false);
  private sliderIndex = new Map<string, number>();

  constructor(
    private cart: CartService,
    private route: ActivatedRoute,
    private productsSvc: ProductService,
    private router: Router,
  ) {
    this.route.queryParamMap.subscribe(q => {
      const categoryId = q.get('categoryId') || undefined;
      const subcategoryId = q.get('subcategoryId') || undefined;
      const name = q.get('q') || undefined;
      this.fetch({ category: categoryId, subcategory: subcategoryId, name });
    });
  }

  private fetch(filters: { category?: string; subcategory?: string; name?: string }) {
    this.loading.set(true);
    this.productsSvc.getAll({ page: 1, pageSize: 24, category: filters.category, subcategory: filters.subcategory, name: filters.name }).subscribe({
      next: (res) => this.products.set(res?.items ?? []),
      error: () => this.loading.set(false),
      complete: () => this.loading.set(false)
    });
  }

  goToDetails(p: any) {
    const id = p?.id || p?._id;
    if (!id) return;
    this.router.navigate(['/user/product', id]);
  }

  private getId(p: any): string | undefined { return p?.id || p?._id; }
  imagesOf(p: any): string[] {
    const imgs: string[] = [];
    const arr: any[] = Array.isArray(p?.images) ? p.images : [];
    if (p?.image) imgs.push(p.image);
    for (const x of arr) if (typeof x === 'string') imgs.push(x);
    return imgs.slice(0, 3).filter(Boolean);
  }
  currentImage(p: any): string | undefined {
    const imgs = this.imagesOf(p);
    if (imgs.length === 0) return undefined;
    const id = this.getId(p) || '';
    const idx = this.sliderIndex.get(id) ?? 0;
    return imgs[(idx + imgs.length) % imgs.length];
  }
  prev(p: any) {
    const id = this.getId(p) || '';
    const imgs = this.imagesOf(p);
    const curr = this.sliderIndex.get(id) ?? 0;
    this.sliderIndex.set(id, (curr - 1 + imgs.length) % Math.max(1, imgs.length));
  }
  next(p: any) {
    const id = this.getId(p) || '';
    const imgs = this.imagesOf(p);
    const curr = this.sliderIndex.get(id) ?? 0;
    this.sliderIndex.set(id, (curr + 1) % Math.max(1, imgs.length));
  }

  // TODO: Replace with data from your product service/resolver
  // products placeholder removed: now fetched via ProductService
}
