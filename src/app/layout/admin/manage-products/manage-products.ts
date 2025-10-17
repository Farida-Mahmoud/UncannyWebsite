import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product/product';
import { CategoryService } from '../../../core/services/category/category';
import { SubcategoryService } from '../../../core/services/subcategory/subcategory';

type Product = {
  id: string;
  name: string;
  details?: string;
  price: number;
  images?: string[];
  category?: string;
  subcategory?: string;
  sizes?: Array<{ name: string; stock: number; price?: number; sku?: string }>;
  stock: number;
  available?: boolean;
  createdAt?: string | Date;
};

@Component({
  selector: 'app-manage-products',
  standalone:true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './manage-products.html',
  styleUrls: ['./manage-products.css']
})
export class ManageProducts {
  items = signal<Product[]>([]);
  total = signal(0);
  loading = signal(false);
  submitted = signal(false);
  msgSuccess = signal<string>('');
  msgError = signal<string>('');

  categories = signal<Array<{ id: string; name: string; slug?: string }>>([]);
  subcategories = signal<Array<{ id: string; name: string; slug?: string; category?: string }>>([]);

  page = signal(1);
  pageSize = signal(10);
  sortBy = signal<'date' | 'price' | 'name' | 'stock'>('date');
  sortDir = signal<'asc' | 'desc'>('desc');
  nameFilter = signal('');
  availabilityFilter = signal<'all' | 'true' | 'false'>('all');

  isEditing = signal(false);
  editingId = signal<string | null>(null);
  form = signal<Partial<Product>>({
    name: '',
    details: '',
    price: 0,
    images: [],
    category: '',
    subcategory: '',
    sizes: [],
    stock: 0,
    available: true,
  });

  // image upload state
  private files: File[] = [];
  previews = signal<string[]>([]);

  constructor(
    private products: ProductService,
    private categoriesSvc: CategoryService,
    private subcategoriesSvc: SubcategoryService,
  ) {
    this.load();
    this.loadCategories();
  }

  load() {
    this.loading.set(true);
    this.products.getAll({
      page: this.page(),
      pageSize: this.pageSize(),
      sortBy: this.sortBy(),
      sortDir: this.sortDir(),
      name: this.nameFilter() || undefined,
      available: this.availabilityFilter() === 'all' ? undefined : this.availabilityFilter(),
    }).subscribe({
      next: (res) => {
        this.items.set(((res?.items ?? []) as any[]).map(this.mapProduct));
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      },
      error: (e) => { console.error(e); this.loading.set(false); }
    });
  }

  edit(p: Product) {
    this.isEditing.set(true);
    this.editingId.set(p.id);
    this.form.set({
      name: p.name,
      details: p.details,
      price: p.price,
      images: [...(p.images ?? [])],
      category: p.category,
      subcategory: p.subcategory,
      sizes: (p.sizes ?? []).map(s => ({ name: s.name, stock: s.stock, price: s.price, sku: s.sku })),
      stock: p.stock,
      available: p.available ?? (p.stock > 0),
    });
    this.clearFiles();
  }

  resetForm() {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.form.set({ name: '', details: '', price: 0, images: [], category: '', subcategory: '', sizes: [], stock: 0, available: true });
    this.clearFiles();
  }

  submit() {
    this.submitted.set(true);
    const data = { ...this.form() } as any;
    // basic client-side validation to match backend requirements
    if (!data.name || String(data.name).trim().length === 0) { this.toast('Name is required', 'error'); return; }
    if (!data.details || String(data.details).trim().length === 0) { this.toast('Details are required', 'error'); return; }
    if (data.price == null || isNaN(Number(data.price))) { this.toast('Price is required', 'error'); return; }
    if (data.stock == null || isNaN(Number(data.stock))) { this.toast('Stock is required', 'error'); return; }
    if (!data.category || String(data.category).trim().length === 0) { this.toast('Category is required', 'error'); return; }
    this.loading.set(true);
    if (this.isEditing() && this.editingId()) {
      const payload = this.buildPayload(data);
      this.products.update(this.editingId()!, payload).subscribe({
        next: () => { this.toast('Product updated'); this.resetForm(); this.load(); },
        error: (e) => { console.error(e); this.toast(e?.error?.message || 'Failed to update', 'error'); this.loading.set(false); }
      });
    } else {
      const payload = this.buildPayload(data);
      this.products.create(payload).subscribe({
        next: () => { this.toast('Product created'); this.resetForm(); this.load(); },
        error: (e) => { console.error(e); this.toast(e?.error?.message || 'Failed to create', 'error'); this.loading.set(false); }
      });
    }
  }

  // Helpers for template bindings (avoid object spread in templates)
  updateForm(partial: Partial<Product>) {
    const current = this.form();
    this.form.set({
      name: current.name ?? '',
      details: current.details ?? '',
      price: current.price ?? 0,
      images: current.images ?? [],
      category: current.category ?? '',
      subcategory: current.subcategory ?? '',
      sizes: current.sizes ?? [],
      stock: current.stock ?? 0,
      available: current.available ?? true,
      ...partial,
    });
  }

  setName(val: string) { this.updateForm({ name: val }); }
  setPrice(val: number) { this.updateForm({ price: Number(val) || 0 }); }
  setStock(val: number) { this.updateForm({ stock: Math.max(0, Math.trunc(Number(val) || 0)) }); }
  setCategory(val: string) { this.updateForm({ category: val }); }
  setSubcategory(val: string) { this.updateForm({ subcategory: val }); }
  onCategoryChanged(val: string) {
    this.setCategory(val);
    this.loadSubcategories(val);
  }
  setAvailable(val: string | boolean) { this.updateForm({ available: String(val) === 'true' }); }
  setDetails(val: string) { this.updateForm({ details: val }); }
  setImagesCSV(val: string) {
    const list = String(val)
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    this.updateForm({ images: list });
  }

  remove(id: string) {
    const p = this.items().find(x => x.id === id);
    if (p?.available) { this.toast('Only unavailable products can be deleted', 'error'); return; }
    if (!confirm('Delete this product?')) return;
    this.loading.set(true);
    this.products.delete(id).subscribe({
      next: () => { this.toast('Product deleted'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to delete', 'error'); this.loading.set(false); }
    });
  }

  toggleAvailability(p: Product) {
    const available = p.stock > 0 ? !(p.available ?? true) : false;
    this.loading.set(true);
    this.products.toggleAvailability(p.id, available).subscribe({
      next: () => { this.toast('Availability updated'); this.load(); },
      error: (e) => { console.error(e); this.toast('Failed to toggle', 'error'); this.loading.set(false); }
    });
  }

  setPage(n: number) { if (n < 1) return; this.page.set(n); this.load(); }
  setPageSize(n: number) { this.pageSize.set(n); this.page.set(1); this.load(); }
  setSort(by: 'date' | 'price' | 'name' | 'stock', dir: 'asc' | 'desc') { this.sortBy.set(by); this.sortDir.set(dir); this.load(); }
  setAvailabilityFilter(val: 'all' | 'true' | 'false') { this.availabilityFilter.set(val); this.page.set(1); this.load(); }
  setNameFilter(val: string) { this.nameFilter.set(val); this.page.set(1); this.load(); }

  private mapProduct = (o: any): Product => ({
    id: o.id ?? o._id ?? '',
    name: o.name ?? o.title ?? '',
    details: o.details ?? o.description ?? '',
    price: o.price ?? 0,
    images: o.images ?? [],
    category: (typeof o.category === 'object') ? (o.category?._id ?? '') : (o.category ?? ''),
    subcategory: (typeof o.subcategory === 'object') ? (o.subcategory?._id ?? '') : (o.subcategory ?? ''),
    sizes: Array.isArray(o.sizes) ? o.sizes.map((s: any) => ({ name: s.name, stock: s.stock ?? 0, price: s.price, sku: s.sku })) : [],
    stock: o.stock ?? o.quantity ?? 0,
    available: (typeof o.isActive === 'boolean') ? o.isActive : (o.available ?? ((o.stock ?? o.quantity ?? 0) > 0)),
    createdAt: o.createdAt ?? o.date,
  });

  private toast(m: string, t: 'success' | 'error' = 'success') {
    if (t === 'success') {
      console.log('✅', m);
      this.msgSuccess.set(m);
      this.msgError.set('');
    } else {
      console.error(m);
      this.msgError.set(m);
      this.msgSuccess.set('');
    }
    try { setTimeout(() => { this.msgSuccess.set(''); this.msgError.set(''); }, 3000); } catch {}
  }

  // File handling
  onFilesSelected(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const list = Array.from(input.files || []);
    const images = list.filter(f => f.type.startsWith('image/')).slice(0, 3);
    this.files = images;
    this.previews.set([]);
    for (const f of images) {
      const reader = new FileReader();
      reader.onload = () => {
        const arr = this.previews().slice();
        arr.push(reader.result as string);
        this.previews.set(arr);
      };
      reader.readAsDataURL(f);
    }
  }

  clearFiles() {
    this.files = [];
    this.previews.set([]);
  }

  private loadCategories() {
    this.categoriesSvc.getAll().subscribe({
      next: (arr) => {
        const items = (arr || []).map((c: any) => ({ id: c.id ?? c._id, name: c.name ?? c.slug ?? '' }));
        this.categories.set(items);
        // If current form has category set, load subcategories
        const current = this.form();
        if (current.category) this.loadSubcategories(String(current.category));
      },
      error: (e) => console.error('Failed to load categories', e)
    });
  }

  private loadSubcategories(categoryId: string) {
    if (!categoryId) { this.subcategories.set([]); return; }
    this.subcategoriesSvc.getByCategory(categoryId).subscribe({
      next: (arr) => {
        const items = (arr || []).map((s: any) => ({ id: s.id ?? s._id, name: s.name ?? s.slug ?? '', category: s.category?._id ?? s.category }));
        this.subcategories.set(items);
      },
      error: (e) => console.error('Failed to load subcategories', e)
    });
  }

  private buildPayload(data: any): any {
    if (this.files.length === 0) {
      const { available, ...rest } = data || {};
      const payload: any = { ...rest, isActive: !!available };
      // send canonical fields too, to avoid any mapping mismatch on server
      if (rest.name != null && payload.title == null) payload.title = String(rest.name);
      if (rest.details != null && payload.description == null) payload.description = String(rest.details);
      if (Array.isArray(rest.sizes)) payload.sizes = rest.sizes.map((s: any) => ({ name: s.name, stock: Number(s.stock) || 0, price: s.price, sku: s.sku }));
      return payload;
    }
    const fd = new FormData();
    // basic fields expected by backend (controller maps name/details)
    if (data.name != null) fd.append('name', String(data.name));
    if (data.name != null) fd.append('title', String(data.name));
    if (data.details != null) fd.append('details', String(data.details));
    if (data.details != null) fd.append('description', String(data.details));
    if (data.price != null) fd.append('price', String(data.price));
    if (data.category != null) fd.append('category', String(data.category));
    if (data.subcategory != null) fd.append('subcategory', String(data.subcategory));
    if (Array.isArray(data.sizes)) fd.append('sizes', JSON.stringify(data.sizes.map((s: any) => ({ name: s.name, stock: Number(s.stock) || 0, price: s.price, sku: s.sku }))));
    if (data.stock != null) fd.append('stock', String(data.stock));
    if (data.available != null) fd.append('isActive', String(!!data.available));
    for (const f of this.files) fd.append('images', f);
    return fd;
  }

  // Sizes editing helpers
  addSize() {
    const list = [...(this.form().sizes ?? [])];
    list.push({ name: '', stock: 0 });
    this.updateForm({ sizes: list });
  }
  removeSize(index: number) {
    const list = [...(this.form().sizes ?? [])];
    list.splice(index, 1);
    this.updateForm({ sizes: list });
  }
  setSizeName(index: number, val: string) {
    const list = [...(this.form().sizes ?? [])];
    if (!list[index]) return;
    const cleaned = String(val || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    list[index] = { ...list[index], name: cleaned };
    this.updateForm({ sizes: list });
  }
  setSizeStock(index: number, val: number) {
    const list = [...(this.form().sizes ?? [])];
    if (!list[index]) return;
    list[index] = { ...list[index], stock: Math.max(0, Math.trunc(Number(val) || 0)) };
    // Optionally sync global stock as sum of sizes
    const total = list.reduce((a, s) => a + (Number(s.stock) || 0), 0);
    this.updateForm({ sizes: list, stock: total });
  }
}

