import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Checkout } from './checkout';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { CartService } from '../../../core/services/cart/cart';
import { AuthService } from '../../../core/services/auth/auth';
import { OrderService } from '../../../core/services/order/order';

class MockCartService {
  private _items: any[] = [];
  items() { return this._items; }
  setItems(v: any[]) { this._items = v; }
  clear = jasmine.createSpy('clear');
}

class MockAuthService {
  private _isAuth = false;
  private _isGuest = true;
  isAuthenticated() { return this._isAuth; }
  isGuest() { return this._isGuest; }
  setGuest(v: boolean) { this._isGuest = v; }
  setAuth(v: boolean) { this._isAuth = v; }
}

class MockOrderService {
  create = jasmine.createSpy('create').and.returnValue(of({ _id: 'order-1' }));
}

describe('Checkout (standalone component)', () => {
  let component: Checkout;
  let cart: MockCartService;
  let auth: MockAuthService;
  let orders: MockOrderService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, Checkout],
      providers: [
        { provide: CartService, useClass: MockCartService },
        { provide: AuthService, useClass: MockAuthService },
        { provide: OrderService, useClass: MockOrderService },
      ] as any
    }).compileComponents();

    const fixture = TestBed.createComponent(Checkout);
    component = fixture.componentInstance;
    cart = TestBed.inject(CartService) as any;
    auth = TestBed.inject(AuthService) as any;
    orders = TestBed.inject(OrderService) as any;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should validate form fields for canPlace', () => {
    // Initially invalid (empty form, empty cart)
    cart.setItems([]);
    auth.setAuth(false);
    auth.setGuest(true);
    expect(component.canPlace).toBeFalse();

    // Fill required fields but cart empty => still false
    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.phoneNumber = '+201234567890';
    component.address = '123';
    component.country = 'EG';
    component.city = 'Cairo';
    component.area = 'Nasr';
    component.postalCode = '12345';
    expect(component.canPlace).toBeFalse();

    // Add cart items => true
    cart.setItems([{ productId: 'p1', qty: 1, price: 10 }]);
    expect(component.canPlace).toBeTrue();

    // Placing disables
    component['placing'] = true as any;
    expect(component.canPlace).toBeFalse();
  });

  it('should persist guest info, call OrderService.create, and clear cart on success', () => {
    // Prepare valid state
    cart.setItems([{ productId: 'p1', qty: 2, price: 99.5 }]);
    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.phoneNumber = '+201234567890';
    component.address = '123';
    component.country = 'EG';
    component.city = 'Cairo';
    component.area = 'Nasr';
    component.postalCode = '12345';

    // Execute
    component.confirmCOD();

    // Expectations
    expect(orders.create).toHaveBeenCalled();
    const payloadArg = orders.create.calls.mostRecent().args[0];
    expect(payloadArg.items.length).toBe(1);
    expect(payloadArg.items[0]).toEqual(jasmine.objectContaining({ product: 'p1', qty: 2, price: 99.5 }));
    expect(payloadArg.name).toBe('John Doe');
    expect(payloadArg.email).toBe('john@example.com');

    // Since create returns of({_id:'order-1'}), success flow should run synchronously
    expect(component.success).toBeTrue();
    expect(component.orderNumber).toBe('order-1');
    expect(cart.clear).toHaveBeenCalled();

    // Session storage persistence
    expect(sessionStorage.getItem('guest_email')).toBe('john@example.com');
    expect(sessionStorage.getItem('guest_phone')).toBe('+201234567890');
  });

  it('should set error if cart items lack product identifiers', () => {
    cart.setItems([{ name: 'NoID', qty: 1, price: 10 }]);
    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.phoneNumber = '+201234567890';
    component.address = '123';
    component.country = 'EG';
    component.city = 'Cairo';
    component.area = 'Nasr';
    component.postalCode = '12345';

    component.confirmCOD();

    expect(component.error).toContain('missing product identifiers');
    expect(orders.create).not.toHaveBeenCalled();
  });

  it('should handle order create failure', () => {
    cart.setItems([{ productId: 'p1', qty: 1, price: 10 }]);
    component.name = 'John Doe';
    component.email = 'john@example.com';
    component.phoneNumber = '+201234567890';
    component.address = '123';
    component.country = 'EG';
    component.city = 'Cairo';
    component.area = 'Nasr';
    component.postalCode = '12345';

    orders.create.and.returnValue(throwError(() => ({ error: { message: 'fail' } })));
    component.confirmCOD();

    expect(component.success).toBeFalse();
    expect(component.error).toBe('fail');
  });
});
