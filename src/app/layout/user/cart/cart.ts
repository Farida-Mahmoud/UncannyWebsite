import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart/cart';

@Component({
  selector: 'app-cart',
  standalone:true,
  imports: [CommonModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class Cart {
  constructor(public cart: CartService, private router: Router) {}

  get items() { return this.cart.items; }
  addProduct(data: { id?: string; name: string; price: number; qty?: number; image?: string }) { this.cart.add(data); }
  increase(id: string) { this.cart.increase(id); }
  decrease(id: string) { this.cart.decrease(id); }
  remove(id: string) { this.cart.remove(id); }
  clear() { this.cart.clear(); }
  totalQuantity(): number { return this.cart.totalQuantity(); }
  totalPrice(): number { return this.cart.totalPrice(); }

  proceedToPayment() {
    if (this.items().length === 0) return;
    this.router.navigate(['/user/checkout'], {
      state: { items: this.items(), totalQuantity: this.totalQuantity(), totalPrice: this.totalPrice() }
    });
  }
}
