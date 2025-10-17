import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart/cart';
import { AuthService } from '../../../core/services/auth/auth';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../core/services/order/order';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css'
})
export class Checkout {
  placing = false;
  success = false;
  orderNumber = '';
  error = '';

  // Required shipping/contact form
  name = '';
  email = '';
  phoneNumber = '';
  address = '';
  country = '';
  city = '';
  area = '';
  postalCode = '';
  paymentMethod: 'cash' | 'card' = 'cash';

  constructor(public cart: CartService, public auth: AuthService, private orders: OrderService) {
    try {
      if (!(this.auth.isAuthenticated()) && !(this.auth.isGuest())) {
        this.auth.setGuest(true);
      }
    } catch {}
  }

  get canPlace(): boolean {
    const okUser = (this.auth.isAuthenticated() || this.auth.isGuest());
    const okCart = this.cart.items().length > 0;
    const okForm = !!this.name && !!this.email && !!this.phoneNumber && !!this.address && !!this.country && !!this.city && !!this.area && !!this.postalCode;
    return okUser && okCart && okForm && !this.placing;
  }

  continueAsGuest() { this.auth.setGuest(true); }

  confirmCOD() {
    if (!this.canPlace) return;
    // Persist guest lookup info so My Orders page can fetch guest orders
    try { if (this.email) sessionStorage.setItem('guest_email', this.email); } catch {}
    try { if (this.phoneNumber) sessionStorage.setItem('guest_phone', this.phoneNumber); } catch {}
    const items = this.cart.items().map(i => ({
      product: String((i as any).productId || (i as any).id || '').trim(),
      qty: i.qty,
      price: i.price,
      size: i.size || null,
    })).filter(x => x.product);
    if (items.length === 0) {
      this.error = 'Your cart items are missing product identifiers. Please add products from the product page and try again.';
      return;
    }
    this.placing = true;
    this.error = '';
    this.orders.create({
      items,
      paymentMethod: this.paymentMethod,
      name: this.name,
      email: this.email,
      phoneNumber: this.phoneNumber,
      address: this.address,
      country: this.country,
      city: this.city,
      area: this.area,
      postalCode: this.postalCode,
    }).subscribe({
      next: (order) => {
        this.orderNumber = order?._id || order?.id || '';
        this.success = true;
        this.cart.clear();
        this.placing = false;
        // Keep guest contact so subsequent visits can still see orders
        try { if (this.email) sessionStorage.setItem('guest_email', this.email); } catch {}
        try { if (this.phoneNumber) sessionStorage.setItem('guest_phone', this.phoneNumber); } catch {}
      },
      error: (e) => {
        console.error(e);
        this.error = e?.error?.message || 'Failed to place order. Please try again.';
        this.placing = false;
      }
    });
  }
}
