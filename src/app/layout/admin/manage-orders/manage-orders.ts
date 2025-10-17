import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { OrderService } from '../../../core/services/order/order';

type OrderStatus = 'pending' | 'processing' | 'preparing' | 'shipped' | 'received' | 'canceled_by_admin' | 'canceled_by_customer';

type Order = {
  id: string;
  status: OrderStatus;
  total?: number;
  date?: string | Date;
  items?: Array<{ product: any; quantity: number; price?: number; size?: string }>;
  user?: { email?: string; phone?: string; address?: string; paymentMethod?: string };
  notes?: string;
};

@Component({
  selector: 'app-manage-orders',
  standalone:true,
  imports: [CommonModule, RouterLink],
  templateUrl: './manage-orders.html',
  styleUrls: ['./manage-orders.css']
})
export class ManageOrders {
  // data state
  items = signal<Order[]>([]);
  total = signal(0);
  selectedOrder = signal<Order | null>(null);

  // ui state
  loading = signal(false);
  page = signal(1);
  pageSize = signal(10);
  sortBy = signal<'date' | 'total' | 'status'>('date');
  sortDir = signal<'asc' | 'desc'>('desc');
  statusFilter = signal<OrderStatus | ''>('');

  constructor(private orders: OrderService) {
    this.load();
  }

  // GET with pagination, sorting, filtering
  load() {
    this.loading.set(true);
    this.orders.getAll({
      page: this.page(),
      pageSize: this.pageSize(),
      sortBy: this.sortBy(),
      sortDir: this.sortDir(),
      status: this.statusFilter() || undefined,
    }).subscribe({
      next: (res) => {
        this.items.set((res?.items as any[] | undefined)?.map(this.mapOrder) ?? []);
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading orders:', err);
        this.loading.set(false);
      }
    });
  }

  // View order details by ID
  viewDetails(id: string) {
    this.loading.set(true);
    this.orders.getById(id).subscribe({
      next: (res) => {
        this.selectedOrder.set(this.mapOrder(res));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error fetching order details:', err);
        this.loading.set(false);
      }
    });
  }

  // DELETE order
  remove(id: string) {
    if (!confirm('Are you sure you want to delete this order?')) return;
    this.loading.set(true);
    this.orders.delete(id).subscribe({
      next: () => {
        this.showToast('Order deleted', 'success');
        this.load();
      },
      error: (err) => {
        console.error('Error deleting order:', err);
        this.showToast(err.error?.message || 'Failed to delete order', 'error');
        this.loading.set(false);
      }
    });
  }

  // UPDATE status with business rules
  updateStatus(id: string, nextStatus: OrderStatus) {
    const order = this.items().find(o => o.id === id) || this.selectedOrder();
    if (!order) return;

    // Disallow changing status from terminal states
    const terminal: OrderStatus[] = ['received', 'canceled_by_admin', 'canceled_by_customer'];
    if (terminal.includes(order.status)) {
      this.showToast('Cannot change status of a completed/canceled order', 'error');
      return;
    }

    // Rule: canceled_by_customer allowed only when current status is processing
    if (nextStatus === 'canceled_by_customer' && order.status !== 'processing') {
      this.showToast('Customer cancellation allowed only during processing status', 'error');
      return;
    }

    this.loading.set(true);
    this.orders.updateStatus(id, nextStatus).subscribe({
      next: () => {
        this.showToast('Order status updated', 'success');
        // refresh list and details if open
        this.load();
        if (this.selectedOrder() && this.selectedOrder()!.id === id) this.viewDetails(id);
      },
      error: (err) => {
        console.error('Error updating status:', err);
        this.showToast(err.error?.message || 'Failed to update status', 'error');
        this.loading.set(false);
      }
    });
  }

  // Pagination helpers
  setPage(page: number) {
    if (page < 1) return;
    this.page.set(page);
    this.load();
  }

  setPageSize(size: number) {
    this.pageSize.set(size);
    this.page.set(1);
    this.load();
  }

  // Sorting and filtering
  setSort(by: 'date' | 'total' | 'status', dir: 'asc' | 'desc') {
    this.sortBy.set(by);
    this.sortDir.set(dir);
    this.load();
  }

  setStatusFilter(status: OrderStatus | '') {
    this.statusFilter.set(status);
    this.page.set(1);
    this.load();
  }

  // Mapping helper to normalize backend fields
  private mapOrder = (o: any): Order => ({
    id: o.id ?? o._id ?? '',
    status: this.normalizeStatus(o.status, o.cancelledBy) as OrderStatus,
    total: o.total ?? o.totalAmount ?? 0,
    date: o.createdAt ?? o.date ?? undefined,
    items: (o.items ?? o.products ?? []).map((it: any) => ({
      product: it.product ?? it.productId ?? it,
      quantity: it.quantity ?? it.qty ?? 1,
      price: it.price ?? it.unitPrice ?? undefined,
      size: it.size ?? it.variantSize ?? undefined,
    })),
    user: {
      email: o.user?.email ?? o.email,
      phone: o.user?.phone ?? o.phone,
      address: o.user?.address ?? o.address,
      paymentMethod: o.paymentMethod ?? o.payment?.method,
    },
    notes: o.notes ?? o.note ?? '',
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

  private showToast(message: string, type: 'success' | 'error' = 'success') {
    if (type === 'success') console.log('✅', message);
    else console.error('Error', message);
  }
}
