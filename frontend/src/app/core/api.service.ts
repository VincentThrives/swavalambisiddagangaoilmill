import type { StaffSession } from './auth.service';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { CheckoutResponse, Enquiry, Gateway, Order, OrderStatus, Product, ShopSettings, StaffUser } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiBase;
  private products$?: Observable<Product[]>;

  /** Catalogue, cached for the session so the home page and product pages share one request. */
  readonly products = signal<Product[]>([]);

  loadProducts(): Observable<Product[]> {
    this.products$ ??= this.http.get<Product[]>(`${this.base}/products`).pipe(
      tap(p => this.products.set(p)),
      shareReplay(1),
    );
    return this.products$;
  }

  product(slug: string) { return this.http.get<Product>(`${this.base}/products/${slug}`); }
  settings() { return this.http.get<ShopSettings>(`${this.base}/settings`); }

  placeOrder(body: unknown) { return this.http.post<CheckoutResponse>(`${this.base}/orders`, body); }
  retryPayment(orderNo: string, phone: string, gateway?: Gateway | null) {
    return this.http.post<CheckoutResponse>(`${this.base}/orders/${encodeURIComponent(orderNo)}/pay`, { phone, gateway: gateway ?? null });
  }
  phonePeCheck(orderNo: string, phone: string) {
    return this.http.post<{ order: Order; state: 'PENDING' | 'COMPLETED' | 'FAILED' }>(
      `${this.base}/orders/${encodeURIComponent(orderNo)}/phonepe/check`, { phone });
  }
  verifyPayment(orderNo: string, body: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) {
    return this.http.post<Order>(`${this.base}/orders/${encodeURIComponent(orderNo)}/verify`, body);
  }
  track(orderNo: string, phone: string) {
    return this.http.get<Order>(`${this.base}/orders/${encodeURIComponent(orderNo)}`, { params: { phone } });
  }
  enquiry(body: unknown) { return this.http.post<{ ok: boolean }>(`${this.base}/enquiries`, body); }

  // ---- admin ----
  login(username: string, password: string) {
    return this.http.post<StaffSession>(`${this.base}/admin/login`, { username, password });
  }

  // ---- super admin (hidden) ----
  superLogin(username: string, password: string) {
    return this.http.post<StaffSession>(`${this.base}/superadmin/login`, { username, password });
  }
  admins() { return this.http.get<StaffUser[]>(`${this.base}/superadmin/admins`); }
  createAdmin(body: { name: string; username: string; password: string }) {
    return this.http.post<StaffUser>(`${this.base}/superadmin/admins`, body);
  }
  updateAdmin(id: number, body: { name?: string; active?: boolean }) {
    return this.http.patch<StaffUser>(`${this.base}/superadmin/admins/${id}`, body);
  }
  resetAdminPassword(id: number, password: string) {
    return this.http.put<void>(`${this.base}/superadmin/admins/${id}/password`, { password });
  }
  deleteAdmin(id: number) { return this.http.delete<void>(`${this.base}/superadmin/admins/${id}`); }
  stats() { return this.http.get<any>(`${this.base}/admin/stats`); }
  adminOrders() { return this.http.get<Order[]>(`${this.base}/admin/orders`); }
  setStatus(orderNo: string, status: OrderStatus) {
    return this.http.patch<Order>(`${this.base}/admin/orders/${orderNo}/status`, { status });
  }
  adminProducts() { return this.http.get<Product[]>(`${this.base}/admin/products`); }
  updateProduct(id: number, body: unknown) {
    this.products$ = undefined;
    return this.http.put<Product>(`${this.base}/admin/products/${id}`, body);
  }
  enquiries() { return this.http.get<Enquiry[]>(`${this.base}/admin/enquiries`); }
  markEnquiry(id: number, handled: boolean) {
    return this.http.patch<Enquiry>(`${this.base}/admin/enquiries/${id}`, { handled });
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Cannot reach the server. Please check your internet and try again.';
    return e.error?.message ?? 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
