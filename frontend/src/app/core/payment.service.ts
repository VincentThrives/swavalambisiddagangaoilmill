import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { CheckoutResponse, Order } from './models';

declare global {
  interface Window { Razorpay?: any; }
}

const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';
/** Remembered across the PhonePe redirect, so the return page knows which order to check. */
export const PHONEPE_PENDING_KEY = 'sso-phonepe-pending';

const UPI_APP_NAMES: Record<string, string> = { google_pay: 'Google Pay', phonepe: 'PhonePe', paytm: 'Paytm' };

/**
 * Razorpay Checkout display config: a block for one UPI app at the top.
 * On a phone, "intent" opens that app directly; on a computer, the QR code is scanned with it.
 * Razorpay's other methods stay below as a fallback.
 * https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/configure-payment-methods/
 */
function upiAppFirst(app: string) {
  return {
    display: {
      blocks: {
        app: {
          name: `Pay with ${UPI_APP_NAMES[app] ?? 'UPI'}`,
          instruments: [
            { method: 'upi', flows: ['intent'], apps: [app] },
            { method: 'upi', flows: ['qr'] },
          ],
        },
      },
      sequence: ['block.app'],
      preferences: { show_default_blocks: true },
    },
  };
}

/** Thrown when the customer closes the payment window without paying. */
export class PaymentCancelled extends Error {
  constructor() { super('Payment was not completed.'); }
}

/**
 * Starts payment with the gateway the server chose:
 *  - PhonePe: full-page redirect to PhonePe; the customer comes back to /payment/return,
 *    where the server asks PhonePe for the real status.
 *  - Razorpay: in-page popup; the server verifies the signature and amount.
 * Only a server-verified order counts as paid.
 */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private api = inject(ApiService);
  private loading?: Promise<void>;

  /** Resolves with the paid order (Razorpay). For PhonePe the page navigates away and this never resolves. */
  /**
   * @param upiApp Razorpay UPI app code (e.g. 'google_pay') to show first and open directly.
   */
  async pay(c: CheckoutResponse, upiApp?: string): Promise<Order> {
    if (c.payment.gateway === 'PHONEPE') {
      sessionStorage.setItem(PHONEPE_PENDING_KEY, JSON.stringify({ orderNo: c.order.orderNo, phone: c.order.phone }));
      if (c.payment.mock && !confirm(`TEST MODE — no real payment.\n\nSimulate a successful PhonePe payment of ₹${c.payment.amount / 100} for ${c.order.orderNo}?`)) {
        throw new PaymentCancelled();
      }
      window.location.href = c.payment.redirectUrl!;
      return new Promise<Order>(() => { /* leaving the page */ });
    }
    const res = c.payment.mock ? this.mockRazorpay(c, upiApp) : await this.openRazorpay(c, upiApp);
    return firstValueFrom(this.api.verifyPayment(c.order.orderNo, {
      razorpayOrderId: res.razorpay_order_id,
      razorpayPaymentId: res.razorpay_payment_id,
      razorpaySignature: res.razorpay_signature,
    }));
  }

  private async openRazorpay(c: CheckoutResponse, upiApp?: string): Promise<any> {
    await this.loadScript();
    return new Promise((resolve, reject) => {
      const rzp = new window.Razorpay({
        ...(upiApp ? { config: upiAppFirst(upiApp) } : {}),
        key: c.payment.keyId,
        order_id: c.payment.razorpayOrderId,
        amount: c.payment.amount,
        currency: c.payment.currency,
        name: 'Swavalambi Siddaganga Oil Mill',
        description: `Order ${c.order.orderNo}`,
        image: 'https://www.swavalambisiddagangaoilmill.com/logo.webp',
        prefill: { name: c.payment.name, contact: c.payment.contact, email: c.payment.email ?? undefined },
        notes: { orderNo: c.order.orderNo },
        theme: { color: '#1f3d2b' },
        retry: { enabled: true },
        handler: (r: any) => resolve(r),
        modal: { ondismiss: () => reject(new PaymentCancelled()), confirm_close: true },
      });
      rzp.on('payment.failed', () => { /* Razorpay shows the error and lets the customer retry in the same window */ });
      rzp.open();
    });
  }

  /** Local development only (server started with app.payments.mock=true). */
  private mockRazorpay(c: CheckoutResponse, upiApp?: string) {
    const via = upiApp === 'google_pay' ? 'Google Pay' : 'Razorpay';
    const ok = confirm(`TEST MODE — no real payment.\n\nSimulate a successful ${via} payment of ₹${c.payment.amount / 100} for ${c.order.orderNo}?`);
    if (!ok) throw new PaymentCancelled();
    return {
      razorpay_order_id: c.payment.razorpayOrderId,
      razorpay_payment_id: 'pay_mock_' + Date.now(),
      razorpay_signature: 'mock',
    };
  }

  private loadScript(): Promise<void> {
    if (window.Razorpay) return Promise.resolve();
    this.loading ??= new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = RAZORPAY_SCRIPT;
      s.onload = () => resolve();
      s.onerror = () => { this.loading = undefined; reject(new Error('Could not load the payment window. Check your internet and try again.')); };
      document.body.appendChild(s);
    });
    return this.loading;
  }
}
