import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { SHOP } from '../core/models';
import { PHONEPE_PENDING_KEY } from '../core/payment.service';
import { I18nService } from '../core/i18n.service';

const EN = {
  checking: 'Confirming your payment…', checkingSub: "Checking with PhonePe. Please don't close this page.",
  failed: "Payment didn't go through",
  failedSub: ['No money has been taken for order ', '. If any amount was debited, it will be refunded automatically. Your cart is saved.'],
  tryAgain: 'Try again', callUs: 'Call us',
  pending: 'Waiting for confirmation',
  pendingSub: ["PhonePe hasn't confirmed payment for ", ' yet. This can take a few minutes with some banks. You can check again, or see it later on the Track order page.'],
  checkAgain: 'Check again', track: 'Track order',
  needPhone: 'Confirm your mobile number', needPhoneSub: ['Enter the mobile number used for order ', ' to see its payment status.'],
  mobilePh: '10-digit mobile', checkPayment: 'Check payment',
  error: "Couldn't check the payment",
};
const KN: typeof EN = {
  checking: 'ನಿಮ್ಮ ಪಾವತಿ ಖಚಿತಪಡಿಸಲಾಗುತ್ತಿದೆ…', checkingSub: 'PhonePe ಜೊತೆ ಪರಿಶೀಲಿಸುತ್ತಿದ್ದೇವೆ. ದಯವಿಟ್ಟು ಈ ಪುಟ ಮುಚ್ಚಬೇಡಿ.',
  failed: 'ಪಾವತಿ ಆಗಲಿಲ್ಲ',
  failedSub: ['ಆರ್ಡರ್ ', ' ಗಾಗಿ ಯಾವುದೇ ಹಣ ಕಡಿತವಾಗಿಲ್ಲ. ಒಂದು ವೇಳೆ ಹಣ ಕಡಿತವಾಗಿದ್ದರೆ ಅದು ತಾನಾಗಿಯೇ ಹಿಂತಿರುಗುತ್ತದೆ. ನಿಮ್ಮ ಕಾರ್ಟ್ ಉಳಿಸಲಾಗಿದೆ.'],
  tryAgain: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', callUs: 'ನಮಗೆ ಕರೆ ಮಾಡಿ',
  pending: 'ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ',
  pendingSub: ['ಆರ್ಡರ್ ', ' ಪಾವತಿಯನ್ನು PhonePe ಇನ್ನೂ ಖಚಿತಪಡಿಸಿಲ್ಲ. ಕೆಲವು ಬ್ಯಾಂಕ್‌ಗಳಲ್ಲಿ ಇದಕ್ಕೆ ಕೆಲವು ನಿಮಿಷ ಬೇಕಾಗಬಹುದು. ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ, ಅಥವಾ ನಂತರ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಪುಟದಲ್ಲಿ ನೋಡಿ.'],
  checkAgain: 'ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ', track: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
  needPhone: 'ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಖಚಿತಪಡಿಸಿ', needPhoneSub: ['ಆರ್ಡರ್ ', ' ಗೆ ಬಳಸಿದ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ, ಪಾವತಿ ಸ್ಥಿತಿ ನೋಡಿ.'],
  mobilePh: '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', checkPayment: 'ಪಾವತಿ ಪರಿಶೀಲಿಸಿ',
  error: 'ಪಾವತಿ ಪರಿಶೀಲಿಸಲು ಆಗಲಿಲ್ಲ',
};

type View = 'checking' | 'failed' | 'pending' | 'need-phone' | 'error';

/**
 * PhonePe sends the customer back here after payment. We ask our server, which asks
 * PhonePe directly; the order is only shown as paid if PhonePe says COMPLETED.
 */
@Component({
  selector: 'app-payment-return',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    @let t = tx();
    <div class="wrap page">
      <div class="card box reveal">
        @switch (view()) {
          @case ('checking') {
            <div class="spin"></div>
            <h1>{{ t.checking }}</h1>
            <p>{{ t.checkingSub }}</p>
          }
          @case ('failed') {
            <div class="icon bad">✕</div>
            <h1>{{ t.failed }}</h1>
            <p>{{ t.failedSub[0] }}<b>{{ order() }}</b>{{ t.failedSub[1] }}</p>
            <div class="cta">
              <a routerLink="/checkout" class="btn btn-gold btn-lg">{{ t.tryAgain }}</a>
              <a [href]="'tel:' + shop.phone" class="btn btn-ghost btn-lg">{{ t.callUs }}</a>
            </div>
          }
          @case ('pending') {
            <div class="icon wait">⏳</div>
            <h1>{{ t.pending }}</h1>
            <p>{{ t.pendingSub[0] }}<b>{{ order() }}</b>{{ t.pendingSub[1] }}</p>
            <div class="cta">
              <button class="btn btn-gold btn-lg" (click)="check()">{{ t.checkAgain }}</button>
              <a routerLink="/track" [queryParams]="{ no: order() }" class="btn btn-ghost btn-lg">{{ t.track }}</a>
            </div>
          }
          @case ('need-phone') {
            <div class="icon wait">📱</div>
            <h1>{{ t.needPhone }}</h1>
            <p>{{ t.needPhoneSub[0] }}<b>{{ order() }}</b>{{ t.needPhoneSub[1] }}</p>
            <form class="phone" (ngSubmit)="usePhone()">
              <input class="input" name="ph" [(ngModel)]="phone" inputmode="numeric" maxlength="10" [placeholder]="t.mobilePh">
              <button class="btn btn-primary">{{ t.checkPayment }}</button>
            </form>
          }
          @case ('error') {
            <div class="icon bad">!</div>
            <h1>{{ t.error }}</h1>
            <p>{{ error() }}</p>
            <div class="cta"><button class="btn btn-gold btn-lg" (click)="check()">{{ t.tryAgain }}</button></div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 60px 0; max-width: 620px; }
    .box { padding: 40px 32px; text-align: center; display: grid; gap: 14px; justify-items: center; }
    h1 { font-size: 30px; color: var(--green-800); }
    p { color: #4a463d; max-width: 460px; }
    .cta { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 6px; }
    .icon { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; font-size: 34px; color: #fff; }
    .bad { background: var(--red); }
    .wait { background: var(--gold-100); }
    .spin { width: 56px; height: 56px; border-radius: 50%; border: 5px solid var(--green-100); border-top-color: var(--green-700); animation: spin 0.9s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .phone { display: flex; gap: 8px; width: 100%; max-width: 380px; }
  `],
})
export class PaymentReturnPage implements OnInit, OnDestroy {
  /** ?order=SSO-… from the return URL */
  order = input<string>('');
  private api = inject(ApiService);
  private cart = inject(CartService);
  private router = inject(Router);
  shop = SHOP;
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);

  view = signal<View>('checking');
  error = signal('');
  phone = '';
  private timer?: ReturnType<typeof setTimeout>;
  private tries = 0;
  private left = false;

  ngOnInit() {
    const pending = this.readPending();
    this.phone = pending?.orderNo === this.order() ? pending.phone : this.savedPhone();
    if (!this.order()) { this.router.navigate(['/track']); return; }
    if (!this.phone) { this.view.set('need-phone'); return; }
    this.check();
  }

  ngOnDestroy() { this.left = true; clearTimeout(this.timer); }

  usePhone() {
    if (this.phone.trim()) this.check();
  }

  async check() {
    clearTimeout(this.timer);
    this.view.set('checking');
    try {
      const r = await firstValueFrom(this.api.phonePeCheck(this.order(), this.phone));
      if (r.state === 'COMPLETED' && r.order.paymentStatus === 'PAID') {
        sessionStorage.removeItem(PHONEPE_PENDING_KEY);
        sessionStorage.removeItem('sso-checkout-pending'); // checkout's "retry this order" marker
        sessionStorage.setItem('sso-last-order', JSON.stringify(r.order));
        this.cart.clear();
        if (!this.left) this.router.navigate(['/order', r.order.orderNo], { replaceUrl: true });
      } else if (this.left) {
        return; // the customer moved on: stop checking
      } else if (r.state === 'FAILED') {
        this.view.set('failed');
      } else if (++this.tries < 6) {
        // PENDING: UPI confirmations can lag a few seconds; poll briefly.
        this.timer = setTimeout(() => this.check(), 3000);
      } else {
        this.tries = 0;
        this.view.set('pending');
      }
    } catch (e) {
      const status = (e as any)?.status;
      if (status === 404 || status === 400) { this.view.set('need-phone'); return; }
      this.error.set(errorMessage(e));
      this.view.set('error');
    }
  }

  private readPending(): { orderNo: string; phone: string } | null {
    try { return JSON.parse(sessionStorage.getItem(PHONEPE_PENDING_KEY) || 'null'); } catch { return null; }
  }

  private savedPhone(): string {
    try { return JSON.parse(localStorage.getItem('sso-customer-v1') || '{}').phone ?? ''; } catch { return ''; }
  }
}
