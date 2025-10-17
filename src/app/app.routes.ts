import { Routes } from '@angular/router';

import { Home } from './layout/user/home/home';
import { Products } from './layout/user/products/products';
import { Cart } from './layout/user/cart/cart';
import { Checkout } from './layout/user/checkout/checkout';
import { Profile } from './layout/user/profile/profile';
import { Categories } from './layout/user/categories/categories';
import { Subcategories } from './layout/user/subcategories/subcategories';
import { Faqs as UserFaqs } from './layout/user/faqs/faqs';
import { Testimonials } from './layout/user/testimonials/testimonials';
import { ProductDetail } from './layout/user/product-detail/product-detail';
import { Orders } from './layout/user/orders/orders';
import { Login } from './layout/user/login/login';
import { Signup } from './layout/user/signup/signup';
import { UserShell } from './layout/user/shell/user-shell';
import { AuthGuard } from './core/guards/auth.guard';

import { DashboardHome } from './layout/admin/dashboard-home/dashboard-home';
import { Faqs as AdminFaqs } from './layout/admin/manage-faqs/manage-faqs';
import { ManageProducts } from './layout/admin/manage-products/manage-products';
import { ManageCategories } from './layout/admin/manage-categories/manage-categories';
import { ManageSubcategories } from './layout/admin/manage-subcategories/manage-subcategories';
import { ManageUsers } from './layout/admin/manage-users/manage-users';
import { ManageOrders } from './layout/admin/manage-orders/manage-orders';
import { ManageTestimonials } from './layout/admin/manage-testimonials/manage-testimonials';
import { NotFound } from './layout/user/not-found/not-found';
import { AdminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  // Root redirects
  { path: '', redirectTo: 'user/home', pathMatch: 'full' },
  { path: 'user', redirectTo: 'user/home', pathMatch: 'full' },
  { path: 'admin', redirectTo: 'admin/dashboard-home', pathMatch: 'full' },

  // User-facing routes under UserShell (applies .user-theme)
  {
    path: 'user',
    component: UserShell,
    children: [
      { path: 'home', component: Home },
      { path: 'products', component: Products },
      { path: 'login', component: Login },
      { path: 'signup', component: Signup },
      { path: 'orders', component: Orders, canActivate: [AuthGuard] },
      { path: 'product/:id', component: ProductDetail },
      { path: 'cart', component: Cart },
      { path: 'checkout', component: Checkout },
      { path: 'profile', component: Profile, canActivate: [AuthGuard] },
      { path: 'categories', component: Categories },
      { path: 'subcategories', component: Subcategories },
      { path: 'faqs', component: UserFaqs },
      { path: 'testimonials', component: Testimonials },
    ]
  },

  // Admin routes (prefixed with /admin)
  { path: 'admin/dashboard-home', component: DashboardHome, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/faqs', component: AdminFaqs, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-products', component: ManageProducts, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-categories', component: ManageCategories, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-subcategories', component: ManageSubcategories, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-users', component: ManageUsers, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-orders', component: ManageOrders, canActivate: [AuthGuard, AdminGuard] },
  { path: 'admin/manage-testimonials', component: ManageTestimonials, canActivate: [AuthGuard, AdminGuard] },

  // Fallback
  { path: '**', component: NotFound },
];
