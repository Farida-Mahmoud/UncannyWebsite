import { Injectable } from '@angular/core';
import { signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly storageKey = 'cart_items_v1';
  items = signal<CartItem[]>(this.read());
  notice = signal<string>('');

  private read(): CartItem[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean).map(x => ({
          id: String(x.id || ''),
          productId: x.productId ? String(x.productId) : undefined,
          size: x.size ? String(x.size) : undefined,
          name: String(x.name || ''),
          price: this.toMoney(x.price),
          qty: this.toQty(x.qty),
          image: x.image
        }));
      }
    } catch {}
    return [];
  }

  private persist(): void {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.items())); } catch {}
  }

  add(product: { id?: string; productId?: string; size?: string; name: string; price: number; qty?: number; image?: string }) {
    const baseId = product.productId || product.id || crypto.randomUUID();
    const id = product.size ? `${baseId}:${product.size}` : baseId;
    const name = (product.name || '').trim();
    const price = this.toMoney(product.price);
    const qty = this.toQty(product.qty);
    if (!name) return;
    const list = this.items().slice();
    const idx = list.findIndex(x => x.id === id);
    if (idx >= 0) list[idx] = { ...list[idx], qty: list[idx].qty + qty };
    else list.unshift({ id, productId: product.productId, size: product.size, name, price, qty, image: product.image });
    this.items.set(list); this.persist(); this.say('Added to cart');
  }

  increase(id: string) {
    this.items.set(this.items().map(i => i.id === id ? { ...i, qty: i.qty + 1 } : i));
    this.persist(); this.say('Updated quantity');
  }

  decrease(id: string) {
    this.items.set(this.items().flatMap(i => {
      if (i.id !== id) return [i];
      const q = Math.max(0, i.qty - 1);
      return q === 0 ? [] : [{ ...i, qty: q }];
    }));
    this.persist(); this.say('Updated quantity');
  }

  remove(id: string) {
    this.items.set(this.items().filter(i => i.id !== id));
    this.persist(); this.say('Removed from cart');
  }

  clear() { this.items.set([]); this.persist(); this.say('Cart cleared'); }

  totalQuantity(): number { return this.items().reduce((s, i) => s + this.toQty(i.qty), 0); }
  totalPrice(): number {
    const sum = this.items().reduce((s, i) => s + this.toQty(i.qty) * this.toMoney(i.price), 0);
    return this.toMoney(sum);
  }

  private say(msg: string) {
    this.notice.set(msg);
    setTimeout(() => { if (this.notice() === msg) this.notice.set(''); }, 1500);
  }

  // Coerce to valid quantity (>=1 integer)
  private toQty(v: any): number {
    const n = Math.trunc(Number(v));
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  // Coerce to valid money (>=0, 2 decimals)
  private toMoney(v: any): number {
    let n: number;
    if (typeof v === 'string') {
      // extract the first numeric token from strings like "EGP 100.50" or "1,234.56"
      const cleaned = v.replace(/,/g, '.');
      const match = cleaned.match(/-?\d+(?:\.\d+)?/);
      n = match ? Number(match[0]) : NaN;
    } else {
      n = Number(v);
    }
    const safe = Number.isFinite(n) && !Number.isNaN(n) ? n : 0;
    return Math.round(Math.max(0, safe) * 100) / 100;
  }
}

type CartItem = { id: string; productId?: string; size?: string; name: string; price: number; qty: number; image?: string };
export interface __CartServicePrivate__ {}
