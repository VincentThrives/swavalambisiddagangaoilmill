import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { CheckoutResponse, Gateway, Order, Product, Variant } from '../app/core/models';

/** Storage keys the app uses; tests wipe them so each spec starts clean. */
export function clearStorage() {
  ['sso-lang', 'sso-cart-v1', 'sso-user-token', 'sso-user', 'sso-customer-v1', 'sso-voice-off'].forEach(k => localStorage.removeItem(k));
  ['sso-admin-session', 'sso-last-order', 'sso-checkout-pending', 'sso-phonepe-pending'].forEach(k => sessionStorage.removeItem(k));
  document.documentElement.lang = 'en';
}

export function variant(over: Partial<Variant> = {}): Variant {
  return { id: 11, size: '5L', litres: 5, price: 1400, mrp: 2000, inStock: true, imageUrl: null, ...over };
}

export function product(over: Partial<Product> = {}): Product {
  return {
    id: 1, slug: 'groundnut-oil', name: 'Groundnut Oil', nameKn: 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ',
    tagline: 'The everyday hero of a Karnataka kitchen', description: 'Wood-pressed from hand-sorted groundnuts.',
    bestFor: 'Deep frying, tadka, palya, chutneys',
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/ss/products/g.jpg',
    accent: '#d9a441', badge: 'Best seller', sortOrder: 1, active: true,
    benefits: ['Rich in Vitamin E'],
    variants: [variant(), variant({ id: 12, size: '15L', litres: 15, price: 4200, mrp: 4459 })],
    ...over,
  };
}

/** The six oils the mill sells, enough for the home page and oil finder. */
export function catalogue(): Product[] {
  const rows: [string, string, string][] = [
    ['groundnut-oil', 'Groundnut Oil', 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ'],
    ['sunflower-oil', 'Sunflower Oil', 'ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ'],
    ['gingelly-sesame-oil', 'Gingelly / Sesame Oil', 'ಎಳ್ಳೆಣ್ಣೆ'],
    ['safflower-oil', 'Safflower Oil', 'ಕುಸುಬೆ ಎಣ್ಣೆ'],
    ['coconut-oil', 'Coconut Oil', 'ತೆಂಗಿನ ಎಣ್ಣೆ'],
    ['mustard-oil', 'Mustard Oil', 'ಸಾಸಿವೆ ಎಣ್ಣೆ'],
  ];
  return rows.map(([slug, name, nameKn], i) => product({
    id: i + 1, slug, name, nameKn, badge: i === 0 ? 'Best seller' : null, sortOrder: i,
    variants: [variant({ id: (i + 1) * 10 + 1 }), variant({ id: (i + 1) * 10 + 2, size: '15L', litres: 15, price: 4000 + i })],
  }));
}

/** A paid, placed order; override what a test needs. */
export function order(over: Partial<Order> = {}): Order {
  return {
    id: 1, orderNo: 'SSO-1', customerName: 'Lakshmi Devi', phone: '9845012345', email: null,
    address: '12, SS Puram', city: 'Tumakuru', pincode: '572102', fulfilment: 'DELIVERY', notes: null,
    status: 'PLACED', paymentStatus: 'PAID', gateway: 'PHONEPE', paymentRef: 'T1', razorpayOrderId: null,
    razorpayPaymentId: null, paymentMethod: 'upi', paidAt: null, subtotal: 1400, deliveryFee: 99, total: 1499,
    savings: 600, createdAt: '2026-12-18T10:00:00Z', updatedAt: '2026-12-18T10:00:00Z',
    items: [{ id: 1, variantId: 11, productName: 'Groundnut Oil', size: '5L', imageUrl: null, unitPrice: 1400, unitMrp: 2000, qty: 1, lineTotal: 1400 }],
    ...over,
  };
}
export const unpaid = (over: Partial<Order> = {}) => order({ status: 'AWAITING_PAYMENT', paymentStatus: 'PENDING', paymentRef: null, paymentMethod: null, ...over });

export function checkoutFor(o: Order, gateway: Gateway = 'RAZORPAY', mock = true): CheckoutResponse {
  return {
    order: o,
    payment: {
      gateway, mock, keyId: 'key', razorpayOrderId: gateway === 'RAZORPAY' ? 'order_1' : null,
      // Records the redirect instead of really leaving the test page.
      redirectUrl: gateway === 'PHONEPE' ? 'javascript:void (window.leftForPhonePe = true)' : null, amount: o.total * 100, currency: 'INR',
      name: o.customerName, contact: o.phone, email: null,
    },
  };
}

export const CUSTOMER = { id: 5, name: 'Lakshmi Devi', phone: '9845012345', email: 'l@example.com', createdAt: '2026-12-01T00:00:00Z' };
export function logInCustomer() {
  localStorage.setItem('sso-user-token', 'cust-token');
  localStorage.setItem('sso-user', JSON.stringify(CUSTOMER));
}

/** Creates a page with fake HTTP and a router that records where it was sent. */
export function page<T>(type: Type<T>, inputs: Record<string, unknown> = {}) {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const router = TestBed.inject(Router);
  const navigate = spyOn(router, 'navigate').and.resolveTo(true);
  const navigateByUrl = spyOn(router, 'navigateByUrl').and.resolveTo(true);
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(type);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture, http, navigate, navigateByUrl, el, page: fixture.componentInstance,
    text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' ').trim(); },
    click: (label: string | RegExp) => {
      fixture.detectChanges();
      const b = [...el.querySelectorAll('button')].find(x => typeof label === 'string' ? x.textContent!.trim() === label : label.test(x.textContent!));
      if (!b) throw new Error('no button ' + label);
      b.click();
      fixture.detectChanges();
    },
    /** Lets promises (await …) in the page finish. */
    settle: async () => { for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r)); fixture.detectChanges(); },
    fail: (url: string, status: number, message: string) => http.expectOne(url).flush({ message }, { status, statusText: 'x' }),
  };
}
