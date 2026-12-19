import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { BrandIconComponent } from './brand-icon.component';
import { Component, OnDestroy, computed, inject, input, output, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { OrderReviewsComponent } from './order-reviews.component';
import { DatePipe } from '@angular/common';
import { InrPipe } from '../core/inr.pipe';
import { Order, OrderStatus, STATUS_STEPS, payMethodLabel } from '../core/models';
import { I18nService } from '../core/i18n.service';

const EN = {
  orderNo: 'Order number', placedOn: 'Placed on',
  cancelled: 'This order was cancelled. Call us if this is unexpected.',
  refund: ' Your refund will be processed to the original payment method.',
  pending: '⏳ Payment pending. This order will be confirmed once payment is complete.',
  subtotal: 'Subtotal', delivery: 'Delivery', free: 'FREE', total: 'Total', paidBy: 'Paid by', ref: 'ref',
  pickup: 'Pickup from mill', deliverTo: 'Deliver to',
  millAddress: 'Near Small City Club Road, Sira Gate, TUDA Layout, Tumakuru 572106',
  live: 'This page updates by itself', checked: 'last checked',
  /** English label (from payMethodLabel) → this language; empty = keep English. */
  methods: {} as Record<string, string>,
};
const KN: typeof EN = {
  orderNo: 'ಆರ್ಡರ್ ಸಂಖ್ಯೆ', placedOn: 'ಆರ್ಡರ್ ದಿನಾಂಕ',
  cancelled: 'ಈ ಆರ್ಡರ್ ರದ್ದಾಗಿದೆ. ಇದು ನಿರೀಕ್ಷಿತವಲ್ಲದಿದ್ದರೆ ನಮಗೆ ಕರೆ ಮಾಡಿ.',
  refund: ' ನಿಮ್ಮ ಹಣವನ್ನು ಪಾವತಿಸಿದ ಅದೇ ವಿಧಾನಕ್ಕೆ ಹಿಂತಿರುಗಿಸಲಾಗುವುದು.',
  pending: '⏳ ಪಾವತಿ ಬಾಕಿ ಇದೆ. ಪಾವತಿ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಈ ಆರ್ಡರ್ ದೃಢಪಡಿಸಲಾಗುವುದು.',
  subtotal: 'ಉಪಮೊತ್ತ', delivery: 'ಡೆಲಿವರಿ', free: 'ಉಚಿತ', total: 'ಒಟ್ಟು', paidBy: 'ಪಾವತಿ:', ref: 'ರೆಫ್',
  pickup: 'ಗಾಣದಿಂದ ಪಡೆಯಿರಿ', deliverTo: 'ಡೆಲಿವರಿ ವಿಳಾಸ',
  millAddress: 'ಸ್ಮಾಲ್ ಸಿಟಿ ಕ್ಲಬ್ ರಸ್ತೆ ಹತ್ತಿರ, ಶಿರಾ ಗೇಟ್, ಟೂಡಾ ಲೇಔಟ್, ತುಮಕೂರು 572106',
  live: 'ಈ ಪುಟ ತಾನಾಗಿಯೇ ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತದೆ', checked: 'ಕೊನೆಯ ಪರಿಶೀಲನೆ',
  methods: { 'Card': 'ಕಾರ್ಡ್', 'Net banking': 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್', 'Wallet': 'ವಾಲೆಟ್', 'Test payment': 'ಪರೀಕ್ಷಾ ಪಾವತಿ', 'Online': 'ಆನ್‌ಲೈನ್' },
};

const CHECK_EVERY = 30_000;

/** Order details with a status timeline; shared by the success and tracking pages. */
@Component({
  selector: 'app-order-view',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, InrPipe, DatePipe, BrandIconComponent, OrderReviewsComponent],
  template: `
    @let t = tx();
    @let o = order();
    <div class="card ov">
      <div class="head">
        <div><small>{{ t.orderNo }}</small><b class="no">{{ o.orderNo }}</b></div>
        <div class="r"><small>{{ t.placedOn }}</small><b>{{ o.createdAt | date: 'd MMM y, h:mm a' : undefined : i18n.locale() }}</b></div>
      </div>

      @if (o.status === 'CANCELLED') {
        <div class="alert alert-err">{{ t.cancelled }}{{ o.paymentStatus === 'PAID' ? t.refund : '' }}@if (timeOf('CANCELLED'); as at) { <small class="at">{{ at | date: when : undefined : i18n.locale() }}</small> }</div>
      } @else if (o.paymentStatus !== 'PAID') {
        <div class="alert alert-pending">{{ t.pending }}</div>
      } @else {
        <ol class="timeline">
          @for (s of steps; track s.key; let i = $index) {
            <li [class.done]="i <= stepIndex()" [class.now]="i === stepIndex()"><i></i><span>{{ i18n.status(s.key) }}</span>@if (i <= stepIndex() && timeOf(s.key); as at) { <time [attr.datetime]="at">{{ at | date: when : undefined : i18n.locale() }}</time> }</li>
          }
        </ol>
      }

      @if (moving()) { <p class="live"><i aria-hidden="true"></i>{{ t.live }} · {{ t.checked }} {{ checkedAt() | date: 'h:mm a' : undefined : i18n.locale() }}</p> }

      @if (o.status === 'DELIVERED') { <app-order-reviews [order]="o" /> }

      <ul class="items">
        @for (it of o.items; track it.id) {
          <li><img [src]="it.imageUrl | cdn: 60 : (it | oilArt: it.size)" alt=""><span><b>{{ i18n.itemName(it.productName) }}</b><small>{{ it.size }} × {{ it.qty }}</small></span><b>{{ it.lineTotal | inr }}</b></li>
        }
      </ul>

      <div class="rows">
        <div><span>{{ t.subtotal }}</span><span>{{ o.subtotal | inr }}</span></div>
        <div><span>{{ t.delivery }}</span><span>{{ o.deliveryFee === 0 ? t.free : (o.deliveryFee | inr) }}</span></div>
        <div class="total"><span>{{ t.total }}</span><span>{{ o.total | inr }}</span></div>
        @if (o.paymentStatus === 'PAID') {
          <div class="paid"><span>✓ {{ t.paidBy }} {{ method(o.paymentMethod) }} @if (o.gateway === 'PHONEPE') { <app-brand-icon name="phonepe" [size]="18" /> }</span><small>{{ o.gateway === 'PHONEPE' ? 'PhonePe' : 'Razorpay' }} {{ t.ref }} {{ o.paymentRef || o.razorpayPaymentId }}</small></div>
        }
      </div>

      <div class="to">
        <b>{{ o.fulfilment === 'PICKUP' ? t.pickup : t.deliverTo }}</b>
        <span>{{ o.customerName }} · {{ o.phone }}</span>
        @if (o.fulfilment === 'DELIVERY') { <span>{{ o.address }}, {{ o.city }} {{ o.pincode }}</span> }
        @else { <span>{{ t.millAddress }}</span> }
      </div>
    </div>
  `,
  styles: [`
    .ov { padding: 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
    .head { display: flex; justify-content: space-between; gap: 12px; }
    .head small { display: block; color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
    .no { font-size: 22px; font-family: var(--serif); color: var(--green-700); }
    .r { text-align: right; }
    .timeline { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .timeline li { position: relative; text-align: center; font-size: 12.5px; color: var(--muted); padding-top: 26px; }
    .timeline li::before { content: ''; position: absolute; top: 9px; left: -50%; width: 100%; height: 3px; background: var(--line); }
    .timeline li:first-child::before { display: none; }
    .timeline li.done::before { background: var(--ok); }
    .timeline i { position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 3px solid var(--line); z-index: 1; }
    .timeline li.done i { background: var(--ok); border-color: var(--ok); }
    .timeline li.now i { box-shadow: 0 0 0 6px rgba(47,122,75,.18); }
    .timeline li.done { color: var(--ink); font-weight: 600; }
    .timeline time { display: block; margin: 3px auto 0; max-width: 70px; font-size: 11.5px; font-weight: 500; line-height: 1.35; color: var(--muted); }
    .at { display: block; margin-top: 4px; }
    .live { display: flex; align-items: center; justify-content: center; gap: 8px; margin: -6px 0 0; font-size: 13px; color: var(--muted); text-align: center; }
    .live i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--ok); animation: live 2s ease-in-out infinite; }
    @keyframes live { 50% { opacity: .25; } }
    @media (prefers-reduced-motion: reduce) { .live i { animation: none; } }
    .items { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
    .items li { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 12px; align-items: center; }
    .items img { width: 48px; height: 48px; border-radius: 10px; object-fit: cover; }
    .items small { display: block; color: var(--muted); }
    .rows { display: grid; gap: 6px; border-top: 1px dashed var(--line); padding-top: 12px; }
    .rows div { display: flex; justify-content: space-between; }
    .total { font-weight: 800; font-size: 18px; }
    .paid { color: var(--ok); font-weight: 700; align-items: center; }
    .paid span { display: inline-flex; align-items: center; gap: 6px; }
    .paid small { overflow-wrap: anywhere; text-align: right; color: var(--muted); font-weight: 400; font-size: 12px; }
    .alert-pending { background: var(--gold-100); color: #7a5a14; }
    .to { background: var(--sand); border-radius: 14px; padding: 14px 16px; display: grid; gap: 2px; font-size: 14.5px; }
    @media (max-width: 560px) {
      /* Phones: steps run down the page, with room for the time beside each. */
      .timeline { grid-template-columns: minmax(0, 1fr); }
      .timeline li { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; text-align: left; font-size: 14.5px; padding: 0 0 16px 34px; }
      .timeline li:last-child { padding-bottom: 0; }
      .timeline li::before { top: calc(-100% + 10px); left: 9px; width: 3px; height: 100%; }
      .timeline i { top: 1px; left: 10px; }
      .timeline span { min-width: 0; overflow-wrap: anywhere; }
      .timeline time { margin: 0; max-width: none; font-size: 12.5px; text-align: right; flex: none; }
      .live { justify-content: flex-start; text-align: left; }
      .head { flex-direction: column; }
      .r { text-align: left; }
    }
  `],
})
export class OrderViewComponent implements OnDestroy {
  order = input.required<Order>();
  /** The mill moved the order on (or the payment came through) while the customer was looking. */
  updated = output<Order>();
  private api = inject(ApiService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  steps = STATUS_STEPS;
  /** Payment method label in the current language (UPI, EMI stay as they are). */
  method = (m: string | null) => { const en = payMethodLabel(m); return this.tx().methods[en] ?? en; };
  stepIndex = computed(() => STATUS_STEPS.findIndex(s => s.key === this.order().status));
  readonly when = 'd MMM, h:mm a';
  /** Older orders have no step times, but the payment time is when they were placed. */
  timeOf(s: OrderStatus): string | null {
    const o = this.order();
    return o.statusTimes?.[s] ?? (s === 'PLACED' ? o.paidAt : null);
  }

  moving = computed(() => !['DELIVERED', 'CANCELLED'].includes(this.order().status));
  checkedAt = signal(new Date());
  private timer = setInterval(() => this.check(), CHECK_EVERY);
  private onShow = () => this.check();
  private checking?: { unsubscribe(): void; closed: boolean };
  constructor() { document.addEventListener('visibilitychange', this.onShow); }
  ngOnDestroy() {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onShow);
    this.checking?.unsubscribe();
  }

  /** Looks for news, but only while the page is on screen and the order can still change. */
  check() {
    if (document.hidden || !this.moving() || (this.checking && !this.checking.closed)) return;
    const asked = this.order();
    this.checking = this.api.track(asked.orderNo, asked.phone).subscribe({
      next: o => {
        this.checkedAt.set(new Date());
        const now = this.order();
        // An answer older than what is on screen (say, from just before a payment) must not undo it.
        if (o.orderNo === now.orderNo && Date.parse(o.updatedAt) > Date.parse(now.updatedAt)) this.updated.emit(o);
      },
      error: () => { /* no signal: keep showing what we have and try again later */ },
    });
  }
}
