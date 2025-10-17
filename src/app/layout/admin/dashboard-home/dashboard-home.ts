import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product/product';
import { OrderService } from '../../../core/services/order/order';
import { CategoryService } from '../../../core/services/category/category';
import { TestimonialsService } from '../../../core/services/testimonials/testimonials';
import { Subscription, forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard-home.html',
  styleUrl: './dashboard-home.css'
})
export class DashboardHome implements OnDestroy {
  private sub = new Subscription();

  productsCount = 0;
  ordersCount = 0;
  categoriesCount = 0;
  testimonialsCount = 0;

  recentActivity: Array<{ message: string; at: string | Date }> = [];

  constructor(
    private products: ProductService,
    private orders: OrderService,
    private categories: CategoryService,
    private testimonials: TestimonialsService,
  ) {
    this.loadStats();
    // Refresh stats when categories change (create/update/delete)
    this.sub.add(this.categories.changed$.subscribe(() => this.loadStats()));
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  private loadStats(): void {
    const stats$ = forkJoin({
      products: this.products.getAll(),
      orders: this.orders.getAll(),
      categories: this.categories.getAll(),
      testimonials: this.testimonials.getAll(),
    });

    this.sub.add(
      stats$.subscribe(({ products, orders, categories, testimonials }) => {
        const productsCount = (products as any)?.total ?? (products as any)?.items?.length ?? (products as any)?.length ?? 0;
        this.productsCount = productsCount;
        const ordersArr = (orders as any)?.items ?? orders ?? [];
        this.ordersCount = ordersArr?.length ?? 0;
        this.categoriesCount = categories?.length ?? 0;
        this.testimonialsCount = testimonials?.length ?? 0;

        const orderActivity = (ordersArr ?? [])
          .slice()
          .sort((a: any, b: any) => new Date(b.createdAt ?? b.date ?? 0).getTime() - new Date(a.createdAt ?? a.date ?? 0).getTime())
          .slice(0, 5)
          .map((o: any) => ({ message: `New order ${o._id ? `#${o._id}` : ''} placed`, at: o.createdAt ?? o.date ?? new Date() }));

        const testiActivity = (testimonials ?? [])
          .slice()
          .sort((a: any, b: any) => new Date(b.createdAt ?? b.date ?? 0).getTime() - new Date(a.createdAt ?? a.date ?? 0).getTime())
          .slice(0, 5)
          .map((t: any) => ({ message: `New testimonial submitted${t.author ? ` by ${t.author}` : ''}` , at: t.createdAt ?? t.date ?? new Date() }));

        this.recentActivity = [...orderActivity, ...testiActivity]
          .sort((a, b) => new Date(b.at as any).getTime() - new Date(a.at as any).getTime())
          .slice(0, 6);
      })
    );
  }

  timeAgo(value: string | Date): string {
    const now = Date.now();
    const ts = new Date(value).getTime();
    const diff = Math.max(0, now - ts);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    return `${weeks}w ago`;
  }

  readonly links = [
    { path: '/admin/dashboard-home', label: 'Dashboard Home' },
    { path: '/admin/manage-products', label: 'Manage Products' },
    { path: '/admin/manage-categories', label: 'Manage Categories' },
    { path: '/admin/manage-subcategories', label: 'Manage Subcategories' },
    { path: '/admin/manage-users', label: 'Manage Users' },
    { path: '/admin/manage-orders', label: 'Manage Orders' },
    { path: '/admin/manage-testimonials', label: 'Manage Testimonials' },
    { path: '/admin/faqs', label: 'FAQs' },
  ];
}
