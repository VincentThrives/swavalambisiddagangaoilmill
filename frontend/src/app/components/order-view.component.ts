import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { BrandIconComponent } from './brand-icon.component';
import { Component, computed, inject, input } from '@angular/core';
import { OrderReviewsComponent } from './order-reviews.component';
import { DatePipe } from '@angular/common';
import { InrPipe } from '../core/inr.pipe';
import { Order, STATUS_STEPS, payMethodLabel } from '../core/models';
import { I18nService } from '../core/i18n.service';

const EN = {
  orderNo: 'Order number', placedOn: 'Placed on',
  cancelled: 'This order was cancelled. Call us if this is unexpected.',
  refund: ' Your refund will be processed to the original payment method.',
  pending: '⏳ Payment pending. This order will be confirmed once payment is complete.',
  subtotal: 'Subtotal', delivery: 'Delivery', free: 'FREE', total: 'Total', paidBy: 'Paid by', ref: 'ref',
  pickup: 'Pickup from mill', deliverTo: 'Deliver to',
  millAddress: 'Near Small City Club Road, Sira Gate, TUDA Layout, Tumakuru 572106',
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
  methods: { 'Card': 'ಕಾರ್ಡ್', 'Net banking': 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್', 'Wallet': 'ವಾಲೆಟ್', 'Test payment': 'ಪರೀಕ್ಷಾ ಪಾವತಿ', 'Online': 'ಆನ್‌ಲೈನ್' },
};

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
        <div class="alert alert-err">{{ t.cancelled }}{{ o.paymentStatus === 'PAID' ? t.refund : '' }}</div>
      } @else if (o.paymentStatus !== 'PAID') {
        <div class="alert alert-pending">{{ t.pending }}</div>
      } @else {
        <ol class="timeline">
          @for (s of steps; track s.key; let i = $index) {
            <li [class.done]="i <= stepIndex()" [class.now]="i === stepIndex()"><i></i><span>{{ i18n.status(s.key) }}</span></li>
          }
        </ol>
      }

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
      .timeline span { font-size: 10.5px; overflow-wrap: anywhere; }
      .head { flex-direction: column; }
      .r { text-align: left; }
    }
  `],
})
export class OrderViewComponent {
  order = input.required<Order>();
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  steps = STATUS_STEPS;
  /** Payment method label in the current language (UPI, EMI stay as they are). */
  method = (m: string | null) => { const en = payMethodLabel(m); return this.tx().methods[en] ?? en; };
  stepIndex = computed(() => STATUS_STEPS.findIndex(s => s.key === this.order().status));
}
