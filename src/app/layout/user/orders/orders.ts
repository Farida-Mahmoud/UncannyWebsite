import { Component, computed, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../../core/services/order/order';
import { ProductService } from '../../../core/services/product/product';
import { CartService } from '../../../core/services/cart/cart';

type OrderStatus = 'pending' | 'processing' | 'preparing' | 'shipped' | 'received' | 'canceled_by_admin' | 'canceled_by_customer';

type OrderItem = { product: any; quantity: number; price?: number; size?: string };
type Order = { id: string; status: OrderStatus; date?: string | Date; items: OrderItem[] };

@Component({
  selector: 'app-orders',
  standalone:true,
  imports: [CommonModule],
  templateUrl: './orders.html',
  styleUrls: ['./orders.css']
})
export class Orders implements OnDestroy {
  loading = signal(false);
  orders = signal<Order[]>([]);

  activeOrders = computed(() => this.orders().filter(o => !this.isTerminal(o.status)));
  oldOrders = computed(() => this.orders().filter(o => this.isTerminal(o.status)));

  private availability = new Map<string, boolean>();
  private productCache = new Map<string, any>();

  private pollHandle: any;

  constructor(
    private ordersApi: OrderService,
    private productsApi: ProductService,
    private cart: CartService,
  ) {
    this.load();
    this.startPolling();
  }

  private load() {
    this.loading.set(true);
    this.ordersApi.getMine().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : [];
        this.orders.set(list.map(this.mapOrder));
        this.prefetchAvailability(this.orders());
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); }
    });
  }

  private mapOrder = (o: any): Order => ({
    id: o.id ?? o._id ?? '',
    status: this.normalizeStatus(o.status, o.cancelledBy) as OrderStatus,
    date: o.createdAt ?? o.date ?? undefined,
    items: (o.items ?? o.products ?? []).map((it: any) => ({
      product: it.product ?? it.productId ?? it,
      quantity: it.quantity ?? it.qty ?? 1,
      price: it.price ?? it.unitPrice ?? undefined,
      size: it.size ?? it.variantSize ?? undefined,
    })),
  });

  private normalizeStatus(raw: any, cancelledBy?: any): OrderStatus {
    const s = String(raw || '').toLowerCase();
    if (!s) return 'pending';
    if (s === 'pending' || s === 'order_pending') return 'pending';
    if (s === 'processing' || s === 'accepted') return 'processing';
    if (s === 'preparing' || s === 'product_process') return 'preparing';
    if (s === 'shipped' || s === 'order_shipping') return 'shipped';
    if (s === 'received' || s === 'order_received') return 'received';
    if (s === 'rejected' || s === 'cancelled' || s === 'canceled') {
      const by = String(cancelledBy || '').toLowerCase();
      return by === 'user' ? 'canceled_by_customer' : 'canceled_by_admin';
    }
    return 'processing';
  }

  private isTerminal(status: OrderStatus): boolean {
    return status === 'received' || status === 'canceled_by_admin' || status === 'canceled_by_customer';
  }

  private getProductId(p: any): string | undefined {
    if (!p) return undefined;
    if (typeof p === 'string') return p;
    return p.id ?? p._id ?? p.productId ?? undefined;
  }

  isAvailableProduct(p: any): boolean {
    if (!p) return false;
    if (typeof p === 'object') {
      const av = (p.available ?? p.isAvailable);
      const stock = p.stock ?? p.quantityInStock ?? p.qtyInStock;
      if (typeof av === 'boolean') return av;
      if (typeof stock === 'number') return stock > 0;
    }
    const id = this.getProductId(p);
    if (!id) return false;
    if (this.availability.has(id)) return !!this.availability.get(id);
    return false;
  }

  private prefetchAvailability(list: Order[]) {
    const ids = new Set<string>();
    for (const o of list) for (const it of o.items) {
      const id = this.getProductId(it.product);
      if (id) ids.add(id);
    }
    ids.forEach(id => {
      if (this.productCache.has(id)) return;
      this.productsApi.getById(id).subscribe({
        next: (prod) => {
          this.productCache.set(id, prod);
          const av = (prod?.available ?? prod?.isAvailable);
          const stock = prod?.stock ?? prod?.quantityInStock ?? prod?.qtyInStock;
          const ok = typeof av === 'boolean' ? av : (typeof stock === 'number' ? stock > 0 : false);
          this.availability.set(id, !!ok);
        },
        error: () => { this.availability.set(id, false); }
      });
    });
  }

  orderAgain(item: OrderItem) {
    const id = this.getProductId(item.product);
    const prod = (id ? this.productCache.get(id) : (typeof item.product === 'object' ? item.product : undefined)) || undefined;
    if (!prod || !this.isAvailableProduct(prod)) return;
    const size = item.size || undefined;
    const name = `${prod.name ?? prod.title ?? 'Product'}${size ? ' • Size: ' + size : ''}`;
    const price = Number(item.price ?? prod.price ?? 0) || 0;
    const image = prod.image ?? prod.thumbnail ?? (Array.isArray(prod.images) ? (typeof prod.images[0] === 'string' ? prod.images[0] : prod.images[0]?.url) : undefined);
    const qty = Math.max(1, Number(item.quantity) || 1);
    this.cart.add({ productId: id, size, name, price, qty, image });
  }

  orderAgainAll(order: Order) {
    for (const it of order.items) {
      this.orderAgain(it);
    }
  }

  refresh() { this.load(); }

  cancelOrder(id: string) {
    this.ordersApi.cancel(id).subscribe({
      next: () => this.load(),
      error: () => {}
    });
  }

  private startPolling() {
    try { this.stopPolling(); } catch {}
    this.pollHandle = setInterval(() => this.load(), 5000);
  }

  private stopPolling() {
    if (this.pollHandle) { clearInterval(this.pollHandle); this.pollHandle = undefined; }
  }

  ngOnDestroy(): void { this.stopPolling(); }
}
