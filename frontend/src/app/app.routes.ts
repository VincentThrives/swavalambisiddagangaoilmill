import { Routes } from '@angular/router';
import { customerGuard } from './core/account.service';
import { adminGuard, superGuard } from './core/auth.service';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home.page').then(m => m.HomePage) },
  { path: 'oil/:slug', loadComponent: () => import('./pages/product.page').then(m => m.ProductPage) },
  { path: 'checkout', loadComponent: () => import('./pages/checkout.page').then(m => m.CheckoutPage) },
  { path: 'order/:orderNo', loadComponent: () => import('./pages/order-success.page').then(m => m.OrderSuccessPage) },
  { path: 'payment/return', loadComponent: () => import('./pages/payment-return.page').then(m => m.PaymentReturnPage) },
  { path: 'track', loadComponent: () => import('./pages/track.page').then(m => m.TrackPage) },
  { path: 'login', loadComponent: () => import('./pages/login.page').then(m => m.LoginPage) },
  { path: 'account', canActivate: [customerGuard], loadComponent: () => import('./pages/account.page').then(m => m.AccountPage) },
  { path: 'contact', loadComponent: () => import('./pages/contact.page').then(m => m.ContactPage) },
  { path: 'legal', pathMatch: 'full', redirectTo: 'legal/terms' },
  { path: 'legal/:page', loadComponent: () => import('./pages/policy.page').then(m => m.PolicyPage) },
  { path: 'admin/login', loadComponent: () => import('./pages/admin/admin-login.page').then(m => m.AdminLoginPage) },
  // Hidden super admin: not linked anywhere. /super-admin and /super_admin also work.
  { path: 'superadmin', data: { superMode: true }, loadComponent: () => import('./pages/admin/admin-login.page').then(m => m.AdminLoginPage) },
  { path: 'superadmin/dashboard', canActivate: [superGuard], loadComponent: () => import('./pages/admin/admin.page').then(m => m.AdminPage) },
  { path: 'super-admin', pathMatch: 'full', redirectTo: 'superadmin' },
  { path: 'super_admin', pathMatch: 'full', redirectTo: 'superadmin' },
  { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin.page').then(m => m.AdminPage) },
  { path: '**', redirectTo: '' },
];
