import type { StaffSession } from './auth.service';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AdminReview, CheckoutResponse, Enquiry, Gateway, MissedQuestion, Order, OrderStatus, Product, ProductRating, ProductReviews, Reviewable, ReviewStatus,
  ShopOptions, ShopSettings, StaffUser,
} from './models';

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

  // ---- reviews ----
  /** Average stars per oil (by product id), for the cards. Asked for once per visit. */
  readonly ratings = signal<Record<number, ProductRating>>({});
  private ratingsAsked = false;
  loadRatings() {
    if (this.ratingsAsked) return;
    this.ratingsAsked = true;
    this.http.get<ProductRating[]>(`${this.base}/reviews/ratings`).subscribe({
      next: r => this.ratings.set(Object.fromEntries(r.map(x => [x.productId, x]))),
      error: () => { /* cards simply show no stars */ },
    });
  }
  productReviews(slug: string) { return this.http.get<ProductReviews>(`${this.base}/products/${slug}/reviews`); }
  reviewPhotoUrl(id: string) { return `${this.base}/reviews/photos/${id}`; }
  orderReviews(orderNo: string, phone: string) {
    return this.http.get<Reviewable[]>(`${this.base}/orders/${encodeURIComponent(orderNo)}/reviews`, { params: { phone } });
  }
  addReview(orderNo: string, body: { phone: string; productId: number; rating: number; comment: string; photos: string[] }) {
    return this.http.post<Reviewable>(`${this.base}/orders/${encodeURIComponent(orderNo)}/reviews`, body);
  }
  adminReviews() { return this.http.get<AdminReview[]>(`${this.base}/admin/reviews`); }
  moderateReview(id: number, body: { status?: ReviewStatus; reply?: string }) {
    return this.http.patch<AdminReview>(`${this.base}/admin/reviews/${id}`, body);
  }
  staffReviewPhoto(id: string) { return this.http.get(`${this.base}/admin/reviews/photos/${id}`, { responseType: 'blob' }); }
  deleteReviewPhoto(id: number, photoId: string) {
    return this.http.delete<AdminReview>(`${this.base}/admin/reviews/${id}/photos/${photoId}`);
  }
  shopOptions() { return this.http.get<ShopOptions>(`${this.base}/superadmin/options`); }
  changeShopOptions(body: Partial<Pick<ShopOptions, 'reviewPhotos' | 'reviewWhatsapp' | 'reviewSms' | 'assistant'>>) {
    return this.http.patch<ShopOptions>(`${this.base}/superadmin/options`, body);
  }

  // ---- shop assistant ----
  missedQuestion(text: string) { return this.http.post<void>(`${this.base}/assistant/missed`, { text }); }
  missedQuestions() { return this.http.get<MissedQuestion[]>(`${this.base}/admin/assistant/missed`); }
  deleteMissedQuestion(text: string) { return this.http.delete<void>(`${this.base}/admin/assistant/missed`, { params: { text } }); }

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
