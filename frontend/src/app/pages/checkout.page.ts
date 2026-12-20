import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { AccountService, SavedAddress } from '../core/account.service';
import { BrandIconComponent } from '../components/brand-icon.component';
import { HostListener, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { InrPipe } from '../core/inr.pipe';
import { PAY_OPTIONS, PayOption, payOptionsFor, CheckoutResponse, Gateway, Order } from '../core/models';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../core/i18n.service';

const EN = {
  title: 'Checkout', sub: "No account or OTP needed. We'll call you to confirm before dispatch.",
  empty: 'Your cart is empty.', choose: 'Choose your oils',
  details: 'Your details', detailsSub: 'Where should we bring your oil?', paySub: 'Choose how you would like to pay', deliveryTimes: 'Delivery times', savedAddr: 'Deliver to a saved address', address: 'Address',
  loginHint: ['Have an account? ', 'Log in', ' to use your saved addresses. Or just fill in below, no account needed.'],
  name: 'Full name *', mobile: 'Mobile number *', mobilePh: '10-digit mobile', mobileErr: 'Enter a valid 10-digit mobile number',
  street: 'House no, street, area, landmark *', city: 'City / town', pincode: 'Pincode *', pinErr: 'Enter a 6-digit pincode',
  email: 'Email (optional, for a copy of your order)', notes: 'Delivery note (optional)', notesPh: 'e.g. Deliver after 5 pm',
  saveAddr: 'Save this address to my account',
  payment: 'Payment', recommended: 'Recommended',
  optName: { PHONEPE: 'PhonePe', GOOGLE_PAY: 'Google Pay', RAZORPAY: 'Cards & more' } as Record<PayOption, string>,
  optBlurb: {
    PHONEPE: 'PhonePe app, any UPI app, or a card',
    GOOGLE_PAY: 'Opens GPay on your phone, or scan a QR code',
    RAZORPAY: 'Debit/credit card, net banking, wallets, other UPI',
  } as Record<PayOption, string>,
  phonepeInfo: ["You'll go to the secure ", 'PhonePe', " payment page. On a phone, your UPI app opens directly. Approve the payment, and you'll come straight back here."],
  gpayInfo: ['On your phone, the ', 'Google Pay', ' app opens. Just enter your UPI PIN. On a computer, scan the QR code with Google Pay. Payment is processed securely by Razorpay.'],
  card: 'Debit / credit card', netBanking: 'Net banking', wallets: 'Wallets', anyUpi: 'Any UPI app',
  rzpInfo: ['Pay securely through ', 'Razorpay', ' without leaving this page. We never see your card or UPI PIN.'],
  summary: 'Order summary', addMore: '+ Add more oils', subtotal: 'Subtotal', youSave: 'You save vs MRP',
  delivery: 'Delivery', free: 'FREE', totalToPay: 'Total to pay',
  opening: 'Opening secure payment…', retry: 'Retry payment · ', paySecurely: 'Pay securely · ',
  secure: '🔒 100% secure payment', accepted: 'UPI · Cards · Net banking',
  agree: ['By paying, you agree to our ', 'Terms', ', ', 'Refund & Cancellation', ', ', 'Shipping', ' and ', 'Privacy', ' policies.'],
  fillFields: 'Please fill in the highlighted fields.',
  notCompleted: 'Payment was not completed. Your cart is saved. Tap "Retry payment" when ready.',
};
const KN: typeof EN = {
  title: 'ಚೆಕ್‌ಔಟ್', sub: 'ಖಾತೆ ಅಥವಾ OTP ಬೇಕಿಲ್ಲ. ಕಳುಹಿಸುವ ಮೊದಲು ನಾವು ಕರೆ ಮಾಡಿ ಖಚಿತಪಡಿಸುತ್ತೇವೆ.',
  empty: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿ ಇದೆ.', choose: 'ನಿಮ್ಮ ಎಣ್ಣೆ ಆಯ್ಕೆಮಾಡಿ',
  details: 'ನಿಮ್ಮ ವಿವರಗಳು', detailsSub: 'ನಿಮ್ಮ ಎಣ್ಣೆಯನ್ನು ಎಲ್ಲಿಗೆ ತಲುಪಿಸಬೇಕು?', paySub: 'ಪಾವತಿ ವಿಧಾನ ಆಯ್ಕೆಮಾಡಿ', deliveryTimes: 'ಡೆಲಿವರಿ ಸಮಯ', savedAddr: 'ಉಳಿಸಿದ ವಿಳಾಸಕ್ಕೆ ಡೆಲಿವರಿ', address: 'ವಿಳಾಸ',
  loginHint: ['ಖಾತೆ ಇದೆಯೇ? ಉಳಿಸಿದ ವಿಳಾಸ ಬಳಸಲು ', 'ಲಾಗಿನ್ ಮಾಡಿ', '. ಅಥವಾ ಕೆಳಗೆ ವಿವರ ತುಂಬಿ, ಖಾತೆ ಬೇಕಿಲ್ಲ.'],
  name: 'ಪೂರ್ಣ ಹೆಸರು *', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *', mobilePh: '10 ಅಂಕಿಯ ಸಂಖ್ಯೆ', mobileErr: 'ಸರಿಯಾದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ',
  street: 'ಮನೆ ನಂ., ರಸ್ತೆ, ಏರಿಯಾ, ಹತ್ತಿರದ ಗುರುತು *', city: 'ನಗರ / ಊರು', pincode: 'ಪಿನ್‌ಕೋಡ್ *', pinErr: '6 ಅಂಕಿಯ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ',
  email: 'ಇಮೇಲ್ (ಐಚ್ಛಿಕ, ಆರ್ಡರ್ ಪ್ರತಿ ಪಡೆಯಲು)', notes: 'ಡೆಲಿವರಿ ಸೂಚನೆ (ಐಚ್ಛಿಕ)', notesPh: 'ಉದಾ: ಸಂಜೆ 5 ರ ನಂತರ',
  saveAddr: 'ಈ ವಿಳಾಸವನ್ನು ನನ್ನ ಖಾತೆಯಲ್ಲಿ ಉಳಿಸಿ',
  payment: 'ಪಾವತಿ', recommended: 'ಶಿಫಾರಸು',
  optName: { PHONEPE: 'PhonePe', GOOGLE_PAY: 'Google Pay', RAZORPAY: 'ಕಾರ್ಡ್ ಮತ್ತು ಇತರೆ' },
  optBlurb: {
    PHONEPE: 'PhonePe ಆ್ಯಪ್, ಯಾವುದೇ UPI ಆ್ಯಪ್ ಅಥವಾ ಕಾರ್ಡ್',
    GOOGLE_PAY: 'ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ GPay ತೆರೆಯುತ್ತದೆ, ಅಥವಾ QR ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    RAZORPAY: 'ಡೆಬಿಟ್/ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್, ವಾಲೆಟ್, ಇತರೆ UPI',
  },
  phonepeInfo: ['ನೀವು ಸುರಕ್ಷಿತ ', 'PhonePe', ' ಪಾವತಿ ಪುಟಕ್ಕೆ ಹೋಗುತ್ತೀರಿ. ಫೋನ್‌ನಲ್ಲಿ ನಿಮ್ಮ UPI ಆ್ಯಪ್ ನೇರವಾಗಿ ತೆರೆಯುತ್ತದೆ. ಪಾವತಿ ಒಪ್ಪಿಗೆ ನೀಡಿದ ಕೂಡಲೇ ಇಲ್ಲಿಗೆ ಮರಳುತ್ತೀರಿ.'],
  gpayInfo: ['ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ', 'Google Pay', ' ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ. ನಿಮ್ಮ UPI PIN ಹಾಕಿದರೆ ಸಾಕು. ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ Google Pay ಮೂಲಕ QR ಕೋಡ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ. ಪಾವತಿಯನ್ನು Razorpay ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ವಹಿಸುತ್ತದೆ.'],
  card: 'ಡೆಬಿಟ್ / ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್', netBanking: 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್', wallets: 'ವಾಲೆಟ್', anyUpi: 'ಯಾವುದೇ UPI ಆ್ಯಪ್',
  rzpInfo: ['ಈ ಪುಟ ಬಿಡದೆಯೇ ', 'Razorpay', ' ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿ ಪಾವತಿಸಿ. ನಿಮ್ಮ ಕಾರ್ಡ್ ಅಥವಾ UPI PIN ನಮಗೆ ಎಂದಿಗೂ ಕಾಣುವುದಿಲ್ಲ.'],
  summary: 'ಆರ್ಡರ್ ವಿವರ', addMore: '+ ಇನ್ನಷ್ಟು ಎಣ್ಣೆ ಸೇರಿಸಿ', subtotal: 'ಉಪಮೊತ್ತ', youSave: 'MRP ಗಿಂತ ಉಳಿತಾಯ',
  delivery: 'ಡೆಲಿವರಿ', free: 'ಉಚಿತ', totalToPay: 'ಪಾವತಿಸಬೇಕಾದ ಒಟ್ಟು',
  opening: 'ಸುರಕ್ಷಿತ ಪಾವತಿ ತೆರೆಯುತ್ತಿದೆ…', retry: 'ಮತ್ತೆ ಪಾವತಿಸಿ · ', paySecurely: 'ಸುರಕ್ಷಿತವಾಗಿ ಪಾವತಿಸಿ · ',
  secure: '🔒 100% ಸುರಕ್ಷಿತ ಪಾವತಿ', accepted: 'UPI · ಕಾರ್ಡ್ · ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್',
  agree: ['ಪಾವತಿಸುವ ಮೂಲಕ ನೀವು ನಮ್ಮ ', 'ನಿಯಮಗಳು', ', ', 'ರಿಫಂಡ್ ಮತ್ತು ರದ್ದತಿ', ', ', 'ಶಿಪ್ಪಿಂಗ್', ' ಮತ್ತು ', 'ಗೌಪ್ಯತಾ', ' ನೀತಿಗಳಿಗೆ ಒಪ್ಪುತ್ತೀರಿ.'],
  fillFields: 'ಗುರುತಿಸಿದ ಕ್ಷೇತ್ರಗಳನ್ನು ದಯವಿಟ್ಟು ತುಂಬಿ.',
  notCompleted: 'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ. ನಿಮ್ಮ ಕಾರ್ಟ್ ಉಳಿಸಲಾಗಿದೆ. ಸಿದ್ಧವಾದಾಗ "ಮತ್ತೆ ಪಾವತಿಸಿ" ಒತ್ತಿ.',
};

/** Line icons for the form, drawn on a 24px grid. */
const ICON = {
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20a7.5 7.5 0 0 1 15 0',
  home: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  city: 'M4 20V8l6-3v15M10 20h10V10l-10-1M14 13h2M14 16.5h2',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  note: 'M5 5h14v11h-8l-4 3.500V16H5zM9 9h6M9 12h4',
  card: 'M3 6h18v12H3zM3 10h18M7 14.500h3',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
};

const PROFILE_KEY = 'sso-customer-v1';
const PENDING_KEY = 'sso-checkout-pending';

interface Form {
  name: string; phone: string; email: string;
  address: string; city: string; pincode: string; notes: string;
  fulfilment: 'DELIVERY' | 'PICKUP';
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [NgTemplateOutlet, CdnPipe, OilArtPipe, FormsModule, RouterLink, InrPipe, BrandIconComponent],
  template: `
    @let t = tx();
    <div class="wrap page">
      <h1>{{ t.title }}</h1>
      <p class="sub">{{ t.sub }}</p>

      @if (cart.lines().length === 0) {
        <div class="card empty">
          <p>{{ t.empty }}</p>
          <a routerLink="/" fragment="oils" class="btn btn-primary">{{ t.choose }}</a>
        </div>
      } @else {
        <form class="layout" (ngSubmit)="submit()" #f="ngForm" novalidate>
          <div class="left">
            <section class="card block">
              <header class="head">
                <span class="num">1</span>
                <div><h2>{{ t.details }}</h2><p>{{ t.detailsSub }}</p></div>
                <a class="policy-link" routerLink="/legal/shipping" target="_blank">{{ t.deliveryTimes }}</a>
              </header>
              @if (account.loggedIn()) {
                @if (saved().length) {
                  <div class="saved">
                    <small>{{ t.savedAddr }}</small>
                    <div class="saved-list">
                      @for (a of saved(); track a.id) {
                        <button type="button" class="saved-addr" [class.on]="picked() === a.id" (click)="useAddress(a)">
                          <b>{{ a.label || t.address }}</b>
                          <span>{{ a.name }} · {{ a.address }}, {{ a.pincode }}</span>
                        </button>
                      }
                    </div>
                  </div>
                }
              } @else {
                <p class="login-hint">{{ t.loginHint[0] }}<a routerLink="/login" [queryParams]="{ next: '/checkout' }">{{ t.loginHint[1] }}</a>{{ t.loginHint[2] }}</p>
              }
              <div class="fields">
                <div class="field">
                  <label for="name">{{ t.name }}</label>
                  <div class="in" [class.good]="form.name.trim()">
                    <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.user"/></svg>
                    <input id="name" class="input" name="name" [(ngModel)]="form.name" required autocomplete="name" [class.invalid]="tried() && !form.name.trim()">
                  </div>
                </div>
                <div class="field">
                  <label for="phone">{{ t.mobile }}</label>
                  <div class="phone in" [class.good]="phoneOk()">
                    <span>+91</span>
                    <input id="phone" class="input" name="phone" [(ngModel)]="form.phone" required inputmode="numeric" maxlength="10" autocomplete="tel-national" [placeholder]="t.mobilePh" [class.invalid]="tried() && !phoneOk()">
                  </div>
                  @if (tried() && !phoneOk()) { <span class="err">{{ t.mobileErr }}</span> }
                </div>
                @if (form.fulfilment === 'DELIVERY') {
                  <div class="field full">
                    <label for="address">{{ t.street }}</label>
                    <div class="in" [class.good]="form.address.trim()">
                      <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.home"/></svg>
                      <textarea id="address" class="input" name="address" rows="2" [(ngModel)]="form.address" autocomplete="street-address" [class.invalid]="tried() && !form.address.trim()"></textarea>
                    </div>
                  </div>
                  <div class="field">
                    <label for="city">{{ t.city }}</label>
                    <div class="in" [class.good]="form.city.trim()">
                      <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.city"/></svg>
                      <input id="city" class="input" name="city" [(ngModel)]="form.city" autocomplete="address-level2">
                    </div>
                  </div>
                  <div class="field">
                    <label for="pin">{{ t.pincode }}</label>
                    <div class="in" [class.good]="pinOk()">
                      <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.pin"/></svg>
                      <input id="pin" class="input" name="pincode" [(ngModel)]="form.pincode" inputmode="numeric" maxlength="6" autocomplete="postal-code" [class.invalid]="tried() && !pinOk()">
                    </div>
                    @if (tried() && !pinOk()) { <span class="err">{{ t.pinErr }}</span> }
                  </div>
                }
                <div class="field low">
                  <label for="email">{{ t.email }}</label>
                  <div class="in">
                    <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.mail"/></svg>
                    <input id="email" class="input" type="email" name="email" [(ngModel)]="form.email" autocomplete="email">
                  </div>
                </div>
                <div class="field low">
                  <label for="notes">{{ t.notes }}</label>
                  <div class="in">
                    <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.note"/></svg>
                    <input id="notes" class="input" name="notes" [(ngModel)]="form.notes" [placeholder]="t.notesPh">
                  </div>
                </div>
              </div>
              @if (account.loggedIn() && !picked()) {
                <label class="save-addr"><input type="checkbox" name="saveAddr" [(ngModel)]="saveAddress"> {{ t.saveAddr }}</label>
              }
            </section>

            <section class="card block">
              <header class="head">
                <span class="num">2</span>
                <div><h2>{{ t.payment }}</h2><p>{{ t.paySub }}</p></div>
                <svg class="ico head-lock" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.lock"/></svg>
              </header>
              @if (options().length > 1) {
                <div class="opts" role="radiogroup" [attr.aria-label]="t.payment">
                  @for (g of options(); track g; let first = $first) {
                    <div class="opt" [class.on]="option() === g">
                      <label>
                        <input type="radio" name="gw" [value]="g" [checked]="option() === g" (change)="option.set(g)">
                        <span class="logo">
                          @if (info[g].brand; as brand) { <app-brand-icon [name]="brand" [size]="brand === 'googlepay' ? 36 : 32" /> } @else { <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.card"/></svg> }
                        </span>
                        <span class="txt">
                          <b>{{ t.optName[g] }} @if (first) { <em>{{ t.recommended }}</em> }</b>
                          <small>{{ t.optBlurb[g] }}</small>
                        </span>
                        <span class="dot" aria-hidden="true"></span>
                      </label>
                      @if (option() === g) { <div class="pay-box"><ng-container [ngTemplateOutlet]="payInfo" /></div> }
                    </div>
                  }
                </div>
              } @else {
                <div class="pay-box alone"><ng-container [ngTemplateOutlet]="payInfo" /></div>
              }
              <ng-template #payInfo>
                @switch (option()) {
                  @case ('PHONEPE') {
                    <p><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.lock"/></svg><span>{{ t.phonepeInfo[0] }}<b>{{ t.phonepeInfo[1] }}</b>{{ t.phonepeInfo[2] }}</span></p>
                  }
                  @case ('GOOGLE_PAY') {
                    <p><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.lock"/></svg><span>{{ t.gpayInfo[0] }}<b>{{ t.gpayInfo[1] }}</b>{{ t.gpayInfo[2] }}</span></p>
                  }
                  @default {
                    <div class="methods">
                      <span>{{ t.card }}</span>
                      <span>{{ t.netBanking }}</span>
                      <span>{{ t.wallets }}</span>
                      <span>{{ t.anyUpi }}</span>
                    </div>
                    <p><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="ic.lock"/></svg><span>{{ t.rzpInfo[0] }}<b>{{ t.rzpInfo[1] }}</b>{{ t.rzpInfo[2] }}</span></p>
                  }
                }
              </ng-template>
            </section>
          </div>

          <aside class="summary card">
            <h2>{{ t.summary }}</h2>
            <ul>
              @for (l of cart.lines(); track l.variantId) {
                <li>
                  <img [src]="l.imageUrl | cdn: 80 : (l | oilArt: l.size)" alt="">
                  <div>
                    <b>{{ i18n.isKn() ? l.nameKn || l.name : l.name }}</b>
                    <small>{{ l.size }} · {{ l.price | inr }}</small>
                    <div class="stepper sm">
                      <button type="button" (click)="cart.setQty(l.variantId, l.qty - 1)">−</button>
                      <span>{{ l.qty }}</span>
                      <button type="button" (click)="cart.setQty(l.variantId, l.qty + 1)">+</button>
                    </div>
                  </div>
                  <b>{{ l.price * l.qty | inr }}</b>
                </li>
              }
            </ul>
            <a routerLink="/" fragment="oils" class="addmore">{{ t.addMore }}</a>
            <div class="rows">
              <div><span>{{ t.subtotal }} ({{ cart.litres() }} L)</span><span>{{ cart.subtotal() | inr }}</span></div>
              @if (cart.savings() > 0) { <div class="ok"><span>{{ t.youSave }}</span><span>−{{ cart.savings() | inr }}</span></div> }
              <div><span>{{ t.delivery }}</span><span>{{ fee() === 0 ? t.free : (fee() | inr) }}</span></div>
              <div class="total"><span>{{ t.totalToPay }}</span><span>{{ total() | inr }}</span></div>
            </div>
            @if (error()) { <div class="alert alert-err">{{ error() }}</div> }
            <button type="submit" class="btn btn-gold btn-lg btn-block" [disabled]="busy()">
              {{ busy() ? t.opening : (isRetry() ? t.retry : t.paySecurely) + (total() | inr) }}
            </button>
            <p class="fine accepted">
              <span>{{ t.secure }}</span>
              <span class="logos"><app-brand-icon name="phonepe" [size]="20" /> <app-brand-icon name="googlepay" [size]="24" /> {{ t.accepted }}</span>
            </p>
            <p class="fine agree">{{ t.agree[0] }}<a routerLink="/legal/terms" target="_blank">{{ t.agree[1] }}</a>{{ t.agree[2] }}<a routerLink="/legal/refund" target="_blank">{{ t.agree[3] }}</a>{{ t.agree[4] }}<a routerLink="/legal/shipping" target="_blank">{{ t.agree[5] }}</a>{{ t.agree[6] }}<a routerLink="/legal/privacy" target="_blank">{{ t.agree[7] }}</a>{{ t.agree[8] }}</p>
          </aside>
        </form>
      }
    </div>
  `,
  styles: [`
    .page { padding: 30px 0 60px; }
    h1 { font-size: 38px; color: var(--green-800); }
    .sub { color: var(--muted); margin: 6px 0 24px; }
    .empty { padding: 40px; text-align: center; display: grid; gap: 14px; justify-items: center; }
    .layout { display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px; align-items: start; }
    .left { display: grid; gap: 18px; }
    .block { padding: 0 24px 24px; overflow: hidden; }
    .ico { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .head { display: flex; align-items: center; gap: 14px; margin: 0 -24px 22px; padding: 18px 24px; color: #fff; background: radial-gradient(70% 160% at 100% 0%, rgba(217,164,65,.32), transparent 62%), linear-gradient(110deg, var(--green-900), var(--green-700)); border-bottom: 3px solid var(--gold-500); }
    .head > div { min-width: 0; flex: 1; }
    .head h2 { font-size: 21px; }
    .head p { font-size: 13.5px; color: #d5e2d8; margin-top: 3px; }
    .num { flex: none; width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; font: 700 19px var(--serif); color: var(--green-900); background: linear-gradient(180deg, var(--gold-300), var(--gold-500)); }
    .head-lock { width: 26px; height: 26px; color: var(--gold-300); }
    .summary h2 { font-size: 20px; }
    .opts { display: grid; gap: 12px; }
    .opt { border: 1.5px solid var(--line); border-radius: 18px; background: #fff; overflow: hidden; transition: border-color .2s, box-shadow .2s; }
    .opt:hover { border-color: var(--gold-500); }
    .opt.on { border-color: var(--green-700); box-shadow: 0 0 0 1px var(--green-700), 0 16px 30px -22px rgba(16,36,25,.7); }
    .opt:focus-within:has(input:focus-visible) { outline: 3px solid var(--gold-300); outline-offset: 2px; }
    .opt label { position: relative; display: flex; align-items: center; gap: 14px; padding: 14px 16px; cursor: pointer; }
    .opt input { position: absolute; opacity: 0; pointer-events: none; }
    .logo { flex: none; width: 52px; height: 52px; border-radius: 15px; display: grid; place-items: center; background: #fff; box-shadow: 0 0 0 1px var(--line), 0 6px 14px -10px rgba(29,27,22,.5); color: var(--green-700); }
    .logo .ico { width: 28px; height: 28px; }
    .txt { flex: 1; min-width: 0; display: grid; gap: 2px; }
    .txt b { font-size: 16.5px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
    .txt em { font-style: normal; font-size: 11px; font-weight: 700; background: var(--gold-100); color: #7a5310; border: 1px solid var(--gold-300); padding: 1px 9px; border-radius: 999px; }
    .txt small { color: var(--muted); font-size: 13.5px; line-height: 1.4; }
    .dot { flex: none; width: 24px; height: 24px; border-radius: 50%; border: 2px solid #cfc5b1; background: #fff; transition: border .15s; }
    .on .dot { border: 7px solid var(--green-700); }
    .saved { display: grid; gap: 8px; margin-bottom: 16px; }
    .saved small { font-weight: 600; color: var(--muted); font-size: 13px; }
    .saved-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
    .saved-addr { text-align: left; border: 1.5px solid var(--line); background: #fff; border-radius: 14px; padding: 10px 12px; display: grid; gap: 2px; cursor: pointer; font: inherit; color: inherit; min-width: 0; }
    .saved-addr span { font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .saved-addr.on { border-color: var(--green-700); background: var(--green-100); box-shadow: inset 0 0 0 1px var(--green-700); }
    .login-hint { font-size: 14px; color: var(--muted); margin: 0 0 16px; }
    .login-hint a { color: var(--green-600); font-weight: 600; text-decoration: underline; }
    .save-addr { display: flex; gap: 10px; align-items: center; margin-top: 16px; padding: 12px 14px; border-radius: 14px; background: var(--gold-100); font-size: 14px; font-weight: 600; cursor: pointer; }
    .save-addr input { width: 18px; height: 18px; accent-color: var(--green-700); }
    .accepted { display: grid; gap: 6px; justify-items: center; }
    .accepted .logos { display: inline-flex; align-items: center; gap: 6px; }
    .pay-box { background: var(--green-100); padding: 13px 16px; display: grid; gap: 11px; border-top: 1px solid #d3e2d7; }
    .pay-box.alone { border: 1px solid #d3e2d7; border-radius: 16px; }
    .pay-box p { display: flex; gap: 10px; font-size: 13.5px; color: #33402f; }
    .pay-box .ico { color: var(--green-600); }
    .methods { display: flex; flex-wrap: wrap; gap: 7px; }
    .methods span { background: #fff; border: 1px solid #d3e2d7; border-radius: 999px; padding: 4px 12px; font-weight: 600; font-size: 13px; }
    .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .full { grid-column: 1 / -1; }
    .low { justify-content: flex-end; }
    .field label { font-size: 13.5px; color: #4a463b; }
    .in { position: relative; color: #a08a5c; }
    .in > .ico { position: absolute; left: 14px; top: 14px; pointer-events: none; transition: color .15s; }
    .in .input { width: 100%; min-height: 48px; background: #fffdf9; border-radius: 14px; color: var(--ink); }
    .in > .ico + .input { padding-left: 44px; }
    .in .input::placeholder { font-size: 14px; color: #8d8676; }
    .in textarea.input { resize: none; padding-top: 12px; }
    .in:focus-within { color: var(--green-700); }
    .in .input:focus { background: #fff; }
    .in.good .input { border-color: #9cc3a8; padding-right: 42px; }
    .in.good::after { content: '✓'; position: absolute; right: 13px; top: 14px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: var(--ok); color: #fff; font: 800 12px var(--sans); pointer-events: none; }
    .phone { display: flex; }
    .phone span { display: grid; place-items: center; padding: 0 12px; background: var(--sand); border: 1.5px solid var(--line); border-right: 0; border-radius: 14px 0 0 14px; font-weight: 700; color: var(--green-800); }
    .phone .input { border-radius: 0 14px 14px 0; min-width: 0; }
    .summary { padding: 22px; position: sticky; top: 90px; display: grid; gap: 14px; }
    .summary ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; max-height: 320px; overflow: auto; }
    .summary li { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; }
    .summary li img { width: 56px; height: 56px; border-radius: 12px; object-fit: cover; }
    .summary li small { display: block; color: var(--muted); }
    .stepper.sm { height: 30px; margin-top: 4px; }
    .stepper.sm button { width: 28px; font-size: 16px; }
    .addmore { color: var(--green-600); font-weight: 600; font-size: 14px; }
    .rows { border-top: 1px dashed var(--line); padding-top: 12px; display: grid; gap: 8px; }
    .rows div { display: flex; justify-content: space-between; }
    .rows .ok { color: var(--ok); }
    .rows .total { font-size: 20px; font-weight: 800; border-top: 1px solid var(--line); padding-top: 10px; margin-top: 4px; }
    .fine { color: var(--muted); font-size: 12.5px; text-align: center; }
    .agree { margin-top: -8px; }
    .policy-link { flex: none; font: 600 13px var(--sans); color: #fff; padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(255,255,255,.35); transition: background .15s; }
    .policy-link:hover { background: rgba(255,255,255,.14); }
    .agree a { color: var(--green-600); text-decoration: underline; }
    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; }
      .summary { position: static; }
    }
    @media (max-width: 560px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
      .block { padding: 0 16px 18px; }
      .head { margin: 0 -16px 18px; padding: 14px 16px; gap: 11px; }
      .head h2 { font-size: 19px; } .head p { font-size: 12.5px; }
      .policy-link { font-size: 12px; padding: 6px 10px; }
      .opt label { padding: 12px; gap: 11px; } .logo { width: 46px; height: 46px; }
      h1 { font-size: 30px; }
    }
  `],
})
export class CheckoutPage {
  cart = inject(CartService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  private api = inject(ApiService);
  private router = inject(Router);

  form: Form = this.restoreProfile();
  private payments = inject(PaymentService);
  busy = signal(false);
  error = signal<string | null>(null);
  tried = signal(false);
  /**
   * The unpaid order from the last attempt, if any. Kept in sessionStorage so it survives
   * the round trip to PhonePe: "Try again" then reuses the same order instead of creating another.
   */
  pending: { key: string; orderNo: string } | null = this.readPending();

  info = PAY_OPTIONS;
  ic = ICON;
  options = signal<PayOption[]>([]);
  option = signal<PayOption | null>(null);

  account = inject(AccountService);
  /** Logged-in customer's saved addresses (fields still start empty; one tap fills them). */
  saved = signal<SavedAddress[]>([]);
  picked = signal<number | null>(null);
  saveAddress = true;

  useAddress(a: SavedAddress) {
    this.picked.set(a.id);
    Object.assign(this.form, { name: a.name, phone: a.phone, address: a.address, city: a.city ?? '', pincode: a.pincode });
    if (!this.form.email && this.account.user()?.email) this.form.email = this.account.user()!.email!;
  }

  /** Saves a newly typed address to the profile once, unless it matches one already saved. */
  private saveAddressToAccount() {
    if (!this.account.loggedIn() || this.picked() || !this.saveAddress) return;
    const f = this.form;
    const same = this.saved().some(a => a.address.trim() === f.address.trim() && a.pincode === f.pincode.trim());
    if (same) return;
    this.account.addAddress({
      label: this.saved().length ? 'Other' : 'Home', name: f.name.trim(), phone: f.phone.replace(/\D/g, '').slice(-10),
      address: f.address.trim(), city: f.city.trim(), pincode: f.pincode.trim(), isDefault: false,
    }).subscribe({ next: a => { this.saved.update(s => [...s, a]); this.picked.set(a.id); }, error: () => { /* not critical */ } });
  }

  constructor() {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const start = this.router.getCurrentNavigation();
    if (start?.trigger === 'popstate' || (start && !start.previousNavigation && nav?.type === 'back_forward')) this.leaveIfPaid();
    if (this.account.loggedIn()) {
      this.account.addresses().subscribe({ next: a => this.saved.set(a), error: () => { /* guest checkout still works */ } });
    }
    this.api.settings().subscribe({
      next: s => {
        const opts = payOptionsFor(s.gateways ?? []);
        this.options.set(opts);
        this.option.set(opts[0] ?? null);
      },
      error: () => { /* server decides the gateway if settings can't load */ },
    });
  }

  /** Back to a checkout that was already paid: there is nothing left to buy here, so show the shop. */
  private leaveIfPaid() {
    if (!this.cart.count() && sessionStorage.getItem('sso-last-order')) setTimeout(() => this.router.navigateByUrl('/', { replaceUrl: true }));
  }

  /** Back from the payment page, and the browser shows this page exactly as it was left. */
  @HostListener('window:pageshow', ['$event']) onShow(e: PageTransitionEvent) {
    if (!e.persisted) return;
    this.cart.reload();
    this.busy.set(false);
    this.leaveIfPaid();
  }

  fee = () => this.cart.deliveryFee(this.form.fulfilment === 'PICKUP');
  total = () => this.cart.subtotal() + this.fee();
  phoneOk = () => /^[6-9]\d{9}$/.test(this.form.phone.replace(/\D/g, '').slice(-10));
  pinOk = () => /^\d{6}$/.test(this.form.pincode.trim());

  private body() {
    return {
      ...this.form,
      email: this.form.email.trim() || null,
      phone: this.form.phone.replace(/\D/g, '').slice(-10),
      items: this.cart.lines().map(l => ({ variantId: l.variantId, qty: l.qty })),
    };
  }

  /** True only when paying will retry the same unpaid order (same cart and details). */
  isRetry = () => !!this.pending && this.pending.key === JSON.stringify(this.body());

  async submit() {
    this.tried.set(true);
    this.error.set(null);
    const delivery = this.form.fulfilment === 'DELIVERY';
    if (!this.form.name.trim() || !this.phoneOk() || (delivery && (!this.form.address.trim() || !this.pinOk()))) {
      this.error.set(this.tx().fillFields);
      return;
    }
    this.busy.set(true);
    const body = this.body();
    // Reuse the unpaid order if nothing changed since the last attempt, so retries don't create duplicates.
    const key = JSON.stringify(body);
    const choice = this.option() ? PAY_OPTIONS[this.option()!] : null;
    const gateway = choice?.gateway ?? null;
    try {
      const started = await this.start(body, key, gateway);
      if ('paid' in started) return this.finish(started.paid);
      const { checkout } = started;
      this.pending = { key, orderNo: checkout.order.orderNo };
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(this.pending));
      this.saveProfile();
      this.saveAddressToAccount(); // before PhonePe takes the customer away
      this.finish(await this.payments.pay(checkout, choice?.upiApp)); // PhonePe navigates away here
    } catch (e) {
      this.error.set(e instanceof PaymentCancelled
        ? this.tx().notCompleted
        : e instanceof Error && !(e as any).status ? e.message : errorMessage(e));
      this.busy.set(false);
    }
  }

  /**
   * Pays the unpaid order from the last try, or places a new one. If that order was paid in the meantime it is
   * returned as it is (never charged twice); if the mill cancelled it, a new order is made.
   */
  private async start(body: ReturnType<CheckoutPage['body']>, key: string, gateway: Gateway | null): Promise<{ checkout: CheckoutResponse } | { paid: Order }> {
    if (this.pending?.key === key) {
      const { orderNo } = this.pending;
      try {
        return { checkout: await firstValueFrom(this.api.retryPayment(orderNo, body.phone, gateway)) };
      } catch (e) {
        const status = (e as any)?.status;
        if (status !== 409 && status !== 404) throw e;
        const o = status === 409 ? await firstValueFrom(this.api.track(orderNo, body.phone)) : null;
        if (o?.paymentStatus === 'PAID') return { paid: o };
      }
    }
    return { checkout: await firstValueFrom(this.api.placeOrder({ ...body, gateway })) };
  }

  private finish(paid: Order) {
    this.pending = null;
    sessionStorage.removeItem(PENDING_KEY);
    this.cart.clear();
    sessionStorage.setItem('sso-last-order', JSON.stringify(paid));
    this.router.navigate(['/order', paid.orderNo], { replaceUrl: true }); // back skips the finished checkout
  }

  private readPending(): { key: string; orderNo: string } | null {
    try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null'); } catch { return null; }
  }

  /** Checkout always starts empty: nothing from an earlier order is pre-filled. */
  private restoreProfile(): Form {
    try {
      // Older versions saved name and address here; keep only the mobile number.
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      if (saved && Object.keys(saved).some(k => k !== 'phone')) {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ phone: saved.phone ?? '' }));
      }
    } catch { localStorage.removeItem(PROFILE_KEY); }
    return { name: '', phone: '', email: '', address: '', city: '', pincode: '', notes: '', fulfilment: 'DELIVERY' };
  }

  /**
   * Keeps only the mobile number on this device, so Track order and the PhonePe return page
   * can find the order. Name and address are not stored (this also replaces older saved profiles).
   */
  private saveProfile() {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ phone: this.form.phone.replace(/\D/g, '').slice(-10) }));
  }
}
