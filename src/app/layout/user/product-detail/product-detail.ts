import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../../../core/services/product/product';
import { CartService } from '../../../core/services/cart/cart';
import { ReviewService } from '../../../core/services/review/review';
import { AuthService } from '../../../core/services/auth/auth';
import { API_BASE_URL } from '../../../core/config/api';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product-detail.html',
  styleUrls: ['./product-detail.css']
})
export class ProductDetail {
  loading = signal(false);
  product = signal<any | null>(null);
  selectedSize = signal<string | null>(null);
  qty = signal<number>(1);

  // testimonials
  reviewsLoading = signal(false);
  reviews = signal<any[]>([]);
  yourName = signal('');
  yourMessage = signal('');
  yourRating = signal<number | null>(null);

  // Simple image selection
  imageIndex = signal(0);
  images = computed(() => {
    const p = this.product();
    const imgs: string[] = [];
    if (p?.image) imgs.push(p.image);
    if (Array.isArray(p?.images)) {
      for (const x of p.images) {
        if (typeof x === 'string') imgs.push(x);
        else if (x && typeof x === 'object' && typeof x.url === 'string') imgs.push(x.url);
      }
    }
    const origin = API_BASE_URL.replace(/\/?api\/?$/, '');
    const toAbs = (u: string) => (/^https?:\/\//i.test(u) ? u : (u.startsWith('/uploads') ? `${origin}${u}` : u));
    return imgs.length ? imgs.map(toAbs) : [];
  });
  currentImage = computed(() => {
    const list = this.images();
    const idx = Math.max(0, Math.min(this.imageIndex(), list.length - 1));
    return list[idx];
  });

  sizes = signal<string[]>([]);
  isAdmin = computed(() => this.auth.getRole() === 'admin');

  constructor(private route: ActivatedRoute, private products: ProductService, private cart: CartService, private reviewsApi: ReviewService, private auth: AuthService) {
    this.load();
  }

  deleteReview(r: any) {
    const id = r?.id || r?._id;
    if (!id) return;
    this.reviewsApi.delete(id).subscribe({ next: () => this.loadReviews(), error: () => {} });
  }

  private load() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.loading.set(true);
    this.products.getById(id).subscribe({
      next: (res) => {
        this.product.set(res);
        const sz = Array.isArray(res?.sizes) ? res.sizes.map((s: any) => String(s?.name || '')).filter(Boolean) : [];
        this.sizes.set(sz);
        this.loading.set(false);
        this.loadReviews();
      },
      error: () => { this.loading.set(false); }
    });
  }

  private loadReviews() {
    const p = this.product();
    const productId = p?.id || p?._id;
    if (!productId) return;
    this.reviewsLoading.set(true);
    this.reviewsApi.list(productId).subscribe({
      next: (list) => { this.reviews.set(Array.isArray(list) ? list : []); this.reviewsLoading.set(false); },
      error: () => { this.reviews.set([]); this.reviewsLoading.set(false); }
    });
  }

  selectSize(size: string) { this.selectedSize.set(size); }
  increase() { this.qty.set(this.qty() + 1); }
  decrease() { this.qty.set(Math.max(1, this.qty() - 1)); }

  // Try to check stock for selected size
  stockForSelected(): number | null {
    const p = this.product();
    const sz = this.selectedSize();
    if (!p) return typeof p?.stock === 'number' ? p.stock : null;
    if (sz && Array.isArray(p.sizes)) {
      const found = p.sizes.find((s: any) => String(s?.name || '').toLowerCase() === String(sz).toLowerCase());
      if (found) return Number(found.stock) || 0;
    }
    if (typeof p.stock === 'number') return p.stock;
    if (typeof p.quantityInStock === 'number') return p.quantityInStock;
    return null;
  }

  lowStockWarning(): string | '' {
    const n = this.stockForSelected();
    if (n != null && n <= 5) return `${n} pieces left • Hurry up!`;
    return '';
  }

  addToCart() {
    const requireSize = Array.isArray(this.product()?.sizes) && (this.product()?.sizes?.length || 0) > 0;
    if (requireSize && !this.selectedSize()) { alert('Please choose a size'); return; }
    const p = this.product();
    if (!p) return;
    const productId = p.id || p._id;
    const size = this.selectedSize() || undefined;
    const label = size ? `${p.name || p.title || 'Product'} • Size: ${size}` : (p.name || p.title || 'Product');
    let price = Number(p.price) || 0;
    if (size && Array.isArray(p.sizes)) {
      const found = p.sizes.find((s: any) => String(s?.name || '').toLowerCase() === String(size).toLowerCase());
      if (found && typeof found.price === 'number') price = Number(found.price) || price;
    }
    const image = p.image || (Array.isArray(p.images) ? p.images[0] : undefined);
    const qty = this.qty();
    this.cart.add({ productId, size, name: label, price, qty, image });
  }

  submitTestimonial() {
    const p = this.product();
    const productId = p?.id || p?._id;
    const name = this.yourName().trim();
    const message = this.yourMessage().trim();
    const rating = this.yourRating();
    if (!productId || !name || !message) return;
    this.reviewsApi.create({ name, comment: message, rating: (rating ?? 5), product: productId }).subscribe({
      next: () => { this.yourName.set(''); this.yourMessage.set(''); this.yourRating.set(null); this.loadReviews(); },
      error: () => {}
    });
  }
}
