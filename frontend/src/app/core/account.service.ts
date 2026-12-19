import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Order } from './models';

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
}

export interface SavedAddress {
  id: number;
  label: string | null;
  name: string;
  phone: string;
  address: string;
  city: string | null;
  pincode: string;
  isDefault: boolean;
}

export type AddressInput = Omit<SavedAddress, 'id'>;

interface Session { token: string; customer: Customer; }

const TOKEN_KEY = 'sso-user-token';
const USER_KEY = 'sso-user';

/** Customer login (mobile number + password) and profile. Stays logged in on this device for 30 days. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private http = inject(HttpClient);
  private base = environment.apiBase;

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<Customer | null>(readUser());
  readonly loggedIn = computed(() => !!this.token());
  readonly firstName = computed(() => this.user()?.name.split(' ')[0] ?? '');

  constructor() {
    // Not right here: the auth interceptor needs this service, which is still being created.
    if (this.token()) queueMicrotask(() => this.refresh().subscribe({ error: () => { /* 401 handled by interceptor */ } }));
  }

  register(body: { name: string; phone: string; email: string | null; password: string }) {
    return this.http.post<Session>(`${this.base}/auth/register`, body).pipe(tap(s => this.start(s)));
  }

  login(phone: string, password: string) {
    return this.http.post<Session>(`${this.base}/auth/login`, { phone, password }).pipe(tap(s => this.start(s)));
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.token.set(null);
    this.user.set(null);
  }

  refresh(): Observable<Customer> {
    return this.http.get<Customer>(`${this.base}/me`).pipe(tap(c => this.setUser(c)));
  }

  updateProfile(body: { name: string; email: string | null }) {
    return this.http.put<Customer>(`${this.base}/me`, body).pipe(tap(c => this.setUser(c)));
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.put<void>(`${this.base}/me/password`, { currentPassword, newPassword });
  }

  orders() { return this.http.get<Order[]>(`${this.base}/me/orders`); }
  addresses() { return this.http.get<SavedAddress[]>(`${this.base}/me/addresses`); }
  addAddress(a: AddressInput) { return this.http.post<SavedAddress>(`${this.base}/me/addresses`, a); }
  updateAddress(id: number, a: AddressInput) { return this.http.put<SavedAddress>(`${this.base}/me/addresses/${id}`, a); }
  deleteAddress(id: number) { return this.http.delete<void>(`${this.base}/me/addresses/${id}`); }

  private start(s: Session) {
    localStorage.setItem(TOKEN_KEY, s.token);
    this.token.set(s.token);
    this.setUser(s.customer);
  }

  private setUser(c: Customer) {
    localStorage.setItem(USER_KEY, JSON.stringify(c));
    this.user.set(c);
  }
}

function readUser(): Customer | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
}

/** /account needs a logged-in customer; otherwise go to /login and come back after. */
export const customerGuard: CanActivateFn = (_route, state) => {
  return inject(AccountService).loggedIn() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });
};
