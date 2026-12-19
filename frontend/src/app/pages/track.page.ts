import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { Order } from '../core/models';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { firstValueFrom } from 'rxjs';
import { OrderViewComponent } from '../components/order-view.component';
import { I18nService } from '../core/i18n.service';

const EN = {
  eyebrow: 'Track order', title: "Where's my oil?", sub: 'Enter your order number and the mobile number you used.',
  orderNo: 'Order number', mobile: 'Mobile number', checking: 'Checking…', track: 'Track', payNow: 'Pay now',
  notCompleted: 'Payment was not completed. You can try again any time.',
  needBoth: 'Please enter both the order number and mobile number.',
};
const KN: typeof EN = {
  eyebrow: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್', title: 'ನನ್ನ ಎಣ್ಣೆ ಎಲ್ಲಿದೆ?', sub: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಆರ್ಡರ್‌ಗೆ ಬಳಸಿದ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.',
  orderNo: 'ಆರ್ಡರ್ ಸಂಖ್ಯೆ', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', checking: 'ಪರಿಶೀಲಿಸುತ್ತಿದೆ…', track: 'ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', payNow: 'ಈಗ ಪಾವತಿಸಿ',
  notCompleted: 'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ. ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಬಹುದು.',
  needBoth: 'ದಯವಿಟ್ಟು ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಎರಡನ್ನೂ ನಮೂದಿಸಿ.',
};

@Component({
  selector: 'app-track',
  standalone: true,
  imports: [FormsModule, OrderViewComponent],
  template: `
    @let t = tx();
    <div class="wrap page">
      <span class="eyebrow">{{ t.eyebrow }}</span>
      <h1>{{ t.title }}</h1>
      <p class="sub">{{ t.sub }}</p>

      <form class="card box" (ngSubmit)="find()">
        <div class="field">
          <label for="no">{{ t.orderNo }}</label>
          <input id="no" class="input" name="no" [(ngModel)]="orderNo" placeholder="SSO-261218-1234" required>
        </div>
        <div class="field">
          <label for="ph">{{ t.mobile }}</label>
          <input id="ph" class="input" name="ph" [(ngModel)]="phone" inputmode="numeric" maxlength="10" required>
        </div>
        <button class="btn btn-primary btn-lg" [disabled]="busy()">{{ busy() ? t.checking : t.track }}</button>
      </form>

      @if (error()) { <div class="alert alert-err">{{ error() }}</div> }
      @if (order(); as o) {
        @if (o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED') {
          <button class="btn btn-gold btn-lg" (click)="payNow(o.orderNo)" [disabled]="busy()">{{ t.payNow }} · ₹{{ o.total }}</button>
        }
        <app-order-view [order]="o" (updated)="order.set($event)" />
      }
    </div>
  `,
  styles: [`
    .page { padding: 40px 0 60px; max-width: 760px; display: grid; gap: 16px; }
    h1 { font-size: 40px; color: var(--green-800); }
    .sub { color: var(--muted); margin-top: -8px; }
    .box { padding: 20px; display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: end; }
    @media (max-width: 640px) { .box { grid-template-columns: 1fr; } }
  `],
})
export class TrackPage implements OnInit {
  no = input<string>();
  private api = inject(ApiService);
  private payments = inject(PaymentService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  orderNo = '';
  phone = '';
  busy = signal(false);
  error = signal<string | null>(null);
  order = signal<Order | null>(null);

  ngOnInit() {
    this.orderNo = this.no() ?? '';
    try {
      this.phone = JSON.parse(localStorage.getItem('sso-customer-v1') || '{}').phone ?? '';
    } catch { /* ignore */ }
    if (this.orderNo && this.phone) this.find();
  }

  async payNow(orderNo: string) {
    this.busy.set(true);
    this.error.set(null);
    try {
      const checkout = await firstValueFrom(this.api.retryPayment(orderNo, this.phone.trim()));
      this.order.set(await this.payments.pay(checkout));
    } catch (e) {
      this.error.set(e instanceof PaymentCancelled ? this.tx().notCompleted
        : e instanceof Error && !(e as any).status ? e.message : errorMessage(e));
    }
    this.busy.set(false);
  }

  find() {
    if (!this.orderNo.trim() || !this.phone.trim()) {
      this.error.set(this.tx().needBoth);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.order.set(null);
    this.api.track(this.orderNo.trim(), this.phone.trim()).subscribe({
      next: o => { this.order.set(o); this.busy.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
