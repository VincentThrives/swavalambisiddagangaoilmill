import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal, effect, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountService, AddressInput, SavedAddress } from '../core/account.service';
import { ApiService, errorMessage } from '../core/api.service';
import { TAB } from '../core/back.service';
import { CartService } from '../core/cart.service';
import { InrPipe } from '../core/inr.pipe';
import { Order, Product } from '../core/models';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { OrderViewComponent } from '../components/order-view.component';
import { I18nService } from '../core/i18n.service';

type Tab = 'orders' | 'addresses' | 'profile';
const TABS: Tab[] = ['orders', 'addresses', 'profile'];

const EMPTY_ADDRESS: AddressInput = { label: 'Home', name: '', phone: '', address: '', city: '', pincode: '', isDefault: false };

/** Address labels are stored in English; only the displayed name is translated. */
const LABELS = ['Home', 'Office', 'Shop', 'Other'];

const EN = {
  hello: 'Namaskara', logout: 'Log out',
  tabOrders: 'My orders', tabAddresses: 'Addresses', tabProfile: 'Profile',
  noOrders: 'No orders yet', noOrdersSub: 'Orders you place while logged in will show here.', shopOils: 'Shop oils',
  payNow: 'Pay now', orderAgain: 'Order again', paymentPending: 'Payment pending',
  guestNote: ['Orders placed without logging in are not shown here. Find them on ', 'Track order', '.'],
  address: 'Address', default: 'Default', edit: 'Edit', setDefault: 'Set as default', delete: 'Delete',
  addNew: 'Add a new address', editAddress: 'Edit address', newAddress: 'New address',
  labels: { Home: 'Home', Office: 'Office', Shop: 'Shop', Other: 'Other' } as Record<string, string>,
  name: 'Name *', mobileReq: 'Mobile number *', street: 'House no, street, area, landmark *', city: 'City / town', pincode: 'Pincode *',
  useDefault: 'Use as my default delivery address', saving: 'Saving…', saveAddress: 'Save address', cancel: 'Cancel',
  yourDetails: 'Your details', fullName: 'Full name', mobile: 'Mobile number',
  loginHint: 'This is your login. To change it, please contact us.', emailOpt: 'Email (optional)', saveChanges: 'Save changes',
  changePw: 'Change password', currentPw: 'Current password', newPw: 'New password', min8: 'At least 8 characters', updatePw: 'Update password',
  paid: (no: string) => `Payment received for ${no}. Thank you!`,
  payCancelled: 'Payment was not completed. You can try again any time.',
  unavailable: 'These oils are not available right now.',
  errAddress: 'Please fill in name, a 10-digit mobile number, address and a 6-digit pincode.',
  addressSaved: 'Address saved.',
  confirmDelete: (what: string) => `Delete the address "${what}"?`,
  errName: 'Please enter your name.', profileSaved: 'Your details are saved.',
  errPw: 'Enter your current password and a new one of at least 8 characters.', pwUpdated: 'Password updated.',
};
const KN: typeof EN = {
  hello: 'ನಮಸ್ಕಾರ', logout: 'ಲಾಗ್ ಔಟ್',
  tabOrders: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು', tabAddresses: 'ವಿಳಾಸಗಳು', tabProfile: 'ಪ್ರೊಫೈಲ್',
  noOrders: 'ಇನ್ನೂ ಯಾವುದೇ ಆರ್ಡರ್ ಇಲ್ಲ', noOrdersSub: 'ಲಾಗಿನ್ ಆಗಿ ನೀವು ಮಾಡುವ ಆರ್ಡರ್‌ಗಳು ಇಲ್ಲಿ ಕಾಣುತ್ತವೆ.', shopOils: 'ಎಣ್ಣೆಗಳನ್ನು ನೋಡಿ',
  payNow: 'ಈಗ ಪಾವತಿಸಿ', orderAgain: 'ಮತ್ತೆ ಆರ್ಡರ್ ಮಾಡಿ', paymentPending: 'ಪಾವತಿ ಬಾಕಿ ಇದೆ',
  guestNote: ['ಲಾಗಿನ್ ಆಗದೆ ಮಾಡಿದ ಆರ್ಡರ್‌ಗಳು ಇಲ್ಲಿ ಕಾಣುವುದಿಲ್ಲ. ಅವುಗಳನ್ನು ', 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್', ' ಪುಟದಲ್ಲಿ ನೋಡಿ.'],
  address: 'ವಿಳಾಸ', default: 'ಡೀಫಾಲ್ಟ್', edit: 'ತಿದ್ದಿ', setDefault: 'ಡೀಫಾಲ್ಟ್ ಆಗಿ ಇಡಿ', delete: 'ಅಳಿಸಿ',
  addNew: 'ಹೊಸ ವಿಳಾಸ ಸೇರಿಸಿ', editAddress: 'ವಿಳಾಸ ತಿದ್ದಿ', newAddress: 'ಹೊಸ ವಿಳಾಸ',
  labels: { Home: 'ಮನೆ', Office: 'ಕಚೇರಿ', Shop: 'ಅಂಗಡಿ', Other: 'ಇತರೆ' },
  name: 'ಹೆಸರು *', mobileReq: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *', street: 'ಮನೆ ಸಂಖ್ಯೆ, ರಸ್ತೆ, ಏರಿಯಾ, ಹೆಗ್ಗುರುತು *', city: 'ನಗರ / ಊರು', pincode: 'ಪಿನ್‌ಕೋಡ್ *',
  useDefault: 'ಇದನ್ನು ನನ್ನ ಡೀಫಾಲ್ಟ್ ಡೆಲಿವರಿ ವಿಳಾಸವಾಗಿ ಬಳಸಿ', saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…', saveAddress: 'ವಿಳಾಸ ಉಳಿಸಿ', cancel: 'ರದ್ದುಮಾಡಿ',
  yourDetails: 'ನಿಮ್ಮ ವಿವರಗಳು', fullName: 'ಪೂರ್ಣ ಹೆಸರು', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
  loginHint: 'ಇದು ನಿಮ್ಮ ಲಾಗಿನ್. ಇದನ್ನು ಬದಲಿಸಲು ದಯವಿಟ್ಟು ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.', emailOpt: 'ಇಮೇಲ್ (ಐಚ್ಛಿಕ)', saveChanges: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
  changePw: 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಿಸಿ', currentPw: 'ಈಗಿನ ಪಾಸ್‌ವರ್ಡ್', newPw: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್', min8: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು', updatePw: 'ಪಾಸ್‌ವರ್ಡ್ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ',
  paid: (no: string) => `${no} ಆರ್ಡರ್‌ನ ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!`,
  payCancelled: 'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ. ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಬಹುದು.',
  unavailable: 'ಈ ಎಣ್ಣೆಗಳು ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.',
  errAddress: 'ದಯವಿಟ್ಟು ಹೆಸರು, 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, ವಿಳಾಸ ಮತ್ತು 6 ಅಂಕಿಯ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ.',
  addressSaved: 'ವಿಳಾಸ ಉಳಿಸಲಾಗಿದೆ.',
  confirmDelete: (what: string) => `"${what}" ವಿಳಾಸವನ್ನು ಅಳಿಸಬೇಕೇ?`,
  errName: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರು ನಮೂದಿಸಿ.', profileSaved: 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.',
  errPw: 'ಈಗಿನ ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.', pwUpdated: 'ಪಾಸ್‌ವರ್ಡ್ ಅಪ್‌ಡೇಟ್ ಆಗಿದೆ.',
};

/** The customer's profile: orders, saved addresses and account details. */
@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, FormsModule, RouterLink, DatePipe, InrPipe, OrderViewComponent],
  template: `
    @let t = tx();
    <div class="wrap page">
      <header class="hello reveal">
        <div class="avatar">{{ initials() }}</div>
        <div>
          <h1>{{ t.hello }}, {{ account.firstName() }}</h1>
          <p>+91 {{ account.user()?.phone }} @if (account.user()?.email) { · {{ account.user()?.email }} }</p>
        </div>
        <button class="btn btn-ghost logout" (click)="logout()">{{ t.logout }}</button>
      </header>

      <nav class="tabs" role="tablist">
        <button role="tab" [class.on]="tab() === 'orders'" (click)="go('orders')">📦 {{ t.tabOrders }} @if (orders().length) { <b>{{ orders().length }}</b> }</button>
        <button role="tab" [class.on]="tab() === 'addresses'" (click)="go('addresses')">📍 {{ t.tabAddresses }}</button>
        <button role="tab" [class.on]="tab() === 'profile'" (click)="go('profile')">👤 {{ t.tabProfile }}</button>
      </nav>

      @if (msg()) { <div class="alert" [class.alert-ok]="msg()!.ok" [class.alert-err]="!msg()!.ok">{{ msg()!.text }}</div> }

      @switch (tab()) {
        <!-- ORDERS -->
        @case ('orders') {
          @if (loadingOrders()) {
            <div class="card skeleton" style="height: 120px"></div>
          } @else if (!orders().length) {
            <div class="card empty">
              <div class="big">🛒</div>
              <h2>{{ t.noOrders }}</h2>
              <p>{{ t.noOrdersSub }}</p>
              <a routerLink="/" fragment="oils" class="btn btn-gold btn-lg">{{ t.shopOils }}</a>
            </div>
          } @else {
            <div class="orders">
              @for (o of orders(); track o.orderNo) {
                <article class="card order">
                  <button class="row" (click)="open.set(open() === o.orderNo ? null : o.orderNo)" [attr.aria-expanded]="open() === o.orderNo">
                    <div class="thumbs">
                      @for (it of o.items.slice(0, 3); track it.id) { <img [src]="it.imageUrl | cdn: 60 : (it | oilArt: it.size)" [alt]="i18n.itemName(it.productName)" width="44" height="44"> }
                    </div>
                    <div class="meta">
                      <b>{{ o.orderNo }}</b>
                      <small>{{ o.createdAt | date: 'd MMM y' : undefined : i18n.locale() }} · {{ itemsText(o) }}</small>
                    </div>
                    <div class="right">
                      <b>{{ o.total | inr }}</b>
                      <span class="status" [attr.data-s]="statusKind(o)">{{ statusLabel(o) }}</span>
                    </div>
                    <span class="chev" [class.up]="open() === o.orderNo">⌄</span>
                  </button>
                  @if (open() === o.orderNo) {
                    <div class="detail">
                      <app-order-view [order]="o" (updated)="replace($event)" />
                      <div class="actions">
                        @if (o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED') {
                          <button class="btn btn-gold" (click)="payNow(o)" [disabled]="busy()">{{ t.payNow }} · {{ o.total | inr }}</button>
                        }
                        <button class="btn btn-primary" (click)="reorder(o)">↻ {{ t.orderAgain }}</button>
                      </div>
                    </div>
                  }
                </article>
              }
            </div>
            <p class="fine">{{ t.guestNote[0] }}<a routerLink="/track">{{ t.guestNote[1] }}</a>{{ t.guestNote[2] }}</p>
          }
        }

        <!-- ADDRESSES -->
        @case ('addresses') {
          <div class="addr-grid">
            @for (a of addresses(); track a.id) {
              <div class="card addr" [class.def]="a.isDefault">
                <div class="addr-top">
                  <span class="chip">{{ a.label ? labelName(a.label) : t.address }}</span>
                  @if (a.isDefault) { <span class="default">{{ t.default }}</span> }
                </div>
                <b>{{ a.name }}</b>
                <p>{{ a.address }}@if (a.city) {, {{ a.city }}} {{ a.pincode }}</p>
                <small>+91 {{ a.phone }}</small>
                <div class="addr-actions">
                  <button (click)="editAddress(a)">{{ t.edit }}</button>
                  @if (!a.isDefault) { <button (click)="makeDefault(a)">{{ t.setDefault }}</button> }
                  <button class="del" (click)="removeAddress(a)">{{ t.delete }}</button>
                </div>
              </div>
            }
            @if (!editing()) {
              <button class="card addr add" (click)="newAddress()">
                <span>＋</span>
                {{ t.addNew }}
              </button>
            }
          </div>

          @if (editing(); as ed) {
            <form class="card block form" (ngSubmit)="saveAddress()" novalidate>
              <h2>{{ ed.id ? t.editAddress : t.newAddress }}</h2>
              <div class="labels">
                @for (l of labels; track $index) {
                  <button type="button" class="chip" [class.on]="form.label === l" (click)="form.label = l">{{ t.labels[l] }}</button>
                }
              </div>
              <div class="fields">
                <div class="field"><label for="an">{{ t.name }}</label><input id="an" class="input" name="an" [(ngModel)]="form.name" autocomplete="name"></div>
                <div class="field"><label for="ap">{{ t.mobileReq }}</label><input id="ap" class="input" name="ap" [(ngModel)]="form.phone" inputmode="numeric" maxlength="10" autocomplete="tel-national"></div>
                <div class="field full"><label for="aa">{{ t.street }}</label><textarea id="aa" class="input" rows="2" name="aa" [(ngModel)]="form.address" autocomplete="street-address"></textarea></div>
                <div class="field"><label for="ac">{{ t.city }}</label><input id="ac" class="input" name="ac" [(ngModel)]="form.city" autocomplete="address-level2"></div>
                <div class="field"><label for="az">{{ t.pincode }}</label><input id="az" class="input" name="az" [(ngModel)]="form.pincode" inputmode="numeric" maxlength="6" autocomplete="postal-code"></div>
              </div>
              <label class="check"><input type="checkbox" name="ad" [(ngModel)]="form.isDefault"> {{ t.useDefault }}</label>
              <div class="actions">
                <button class="btn btn-primary" [disabled]="busy()">{{ busy() ? t.saving : t.saveAddress }}</button>
                <button type="button" class="btn btn-ghost" (click)="editing.set(null)">{{ t.cancel }}</button>
              </div>
            </form>
          }
        }

        <!-- PROFILE -->
        @case ('profile') {
          <div class="two">
            <form class="card block form" (ngSubmit)="saveProfile()" novalidate>
              <h2>{{ t.yourDetails }}</h2>
              <div class="field"><label for="pn">{{ t.fullName }}</label><input id="pn" class="input" name="pn" [(ngModel)]="profile.name" autocomplete="name"></div>
              <div class="field"><label>{{ t.mobile }}</label><input class="input" [value]="'+91 ' + account.user()?.phone" disabled><small class="hint">{{ t.loginHint }}</small></div>
              <div class="field"><label for="pe">{{ t.emailOpt }}</label><input id="pe" class="input" type="email" name="pe" [(ngModel)]="profile.email" autocomplete="email"></div>
              <button class="btn btn-primary" [disabled]="busy()">{{ t.saveChanges }}</button>
            </form>

            <form class="card block form" (ngSubmit)="savePassword()" novalidate>
              <h2>{{ t.changePw }}</h2>
              <div class="field"><label for="cp">{{ t.currentPw }}</label><input id="cp" class="input" type="password" name="cp" [(ngModel)]="pw.current" autocomplete="current-password"></div>
              <div class="field"><label for="np">{{ t.newPw }}</label><input id="np" class="input" type="password" name="np" [(ngModel)]="pw.next" autocomplete="new-password" maxlength="72"><small class="hint">{{ t.min8 }}</small></div>
              <button class="btn btn-ghost" [disabled]="busy()">{{ t.updatePw }}</button>
            </form>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .page { padding: 30px 0 70px; display: grid; gap: 18px; }
    .hello { display: flex; align-items: center; gap: 16px; }
    .hello > div:nth-child(2) { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .avatar { width: 64px; height: 64px; border-radius: 50%; background: linear-gradient(135deg, var(--green-600), var(--green-900)); color: var(--gold-300); display: grid; place-items: center; font: 700 24px var(--serif); flex: none; }
    h1 { font-size: 32px; color: var(--green-800); }
    .hello p { color: var(--muted); }
    .logout { margin-left: auto; }
    .tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--line); overflow-x: auto; }
    .tabs button { border: 0; background: none; padding: 12px 14px; font: 600 15px var(--sans); color: var(--muted); border-bottom: 3px solid transparent; cursor: pointer; white-space: nowrap; display: inline-flex; gap: 6px; align-items: center; }
    .tabs button.on { color: var(--green-800); border-color: var(--gold-500); }
    .tabs b { background: var(--green-100); color: var(--green-700); border-radius: 999px; padding: 1px 8px; font-size: 12px; }
    .empty { padding: 40px; text-align: center; display: grid; gap: 10px; justify-items: center; }
    .empty .big { font-size: 44px; }
    .empty p, .fine { color: var(--muted); }
    .fine { font-size: 13.5px; }
    .fine a { color: var(--green-600); text-decoration: underline; }
    .orders { display: grid; gap: 12px; }
    .order { overflow: hidden; }
    .row { width: 100%; display: grid; grid-template-columns: auto 1fr auto 20px; gap: 14px; align-items: center; padding: 14px 16px; background: none; border: 0; text-align: left; cursor: pointer; font: inherit; color: inherit; }
    .thumbs { display: flex; }
    .thumbs img { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; border: 2px solid #fff; margin-left: -12px; background: var(--sand); }
    .thumbs img:first-child { margin-left: 0; }
    .meta { display: grid; min-width: 0; }
    .meta small { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .right { display: grid; justify-items: end; gap: 4px; }
    .status { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: var(--green-100); color: var(--green-700); white-space: nowrap; }
    .status[data-s='unpaid'] { background: #fff2d6; color: #8a5a00; }
    .status[data-s='done'] { background: #e7f6ec; color: var(--ok); }
    .status[data-s='cancelled'] { background: #fbe9e5; color: var(--red); }
    .chev { font-size: 20px; color: var(--muted); transition: transform .2s; }
    .chev.up { transform: rotate(180deg); }
    .detail { border-top: 1px dashed var(--line); padding: 16px; display: grid; gap: 14px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .addr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
    .addr { padding: 16px; display: grid; gap: 6px; align-content: start; }
    .addr.def { border-color: var(--green-700); box-shadow: inset 0 0 0 1px var(--green-700); }
    .addr p { color: #3c392f; font-size: 14px; }
    .addr small { color: var(--muted); }
    .addr-top { display: flex; justify-content: space-between; align-items: center; }
    .default { font-size: 12px; font-weight: 700; color: var(--green-700); }
    .addr-actions { display: flex; gap: 14px; margin-top: 6px; }
    .addr-actions button { border: 0; background: none; padding: 0; font: 600 13.5px var(--sans); color: var(--green-600); cursor: pointer; }
    .addr-actions .del { color: var(--red); margin-left: auto; }
    .add { border: 2px dashed var(--line); background: transparent; box-shadow: none; place-content: center; justify-items: center; min-height: 150px; font: 600 15px var(--sans); color: var(--green-700); cursor: pointer; }
    .add span { font-size: 28px; }
    .block { padding: 22px; }
    .form { display: grid; gap: 14px; align-content: start; }
    .form h2 { font-size: 20px; }
    .labels { display: flex; gap: 8px; flex-wrap: wrap; }
    .labels .chip { cursor: pointer; border: 1.5px solid var(--line); background: #fff; }
    .labels .chip.on { border-color: var(--green-700); background: var(--green-100); }
    .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .full { grid-column: 1 / -1; }
    .check { display: flex; gap: 8px; align-items: center; font-size: 14px; }
    .hint { color: var(--muted); font-size: 12.5px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
    @media (max-width: 720px) {
      h1 { font-size: 24px; }
      .avatar { width: 52px; height: 52px; font-size: 20px; }
      .logout { padding: 0 14px; height: 40px; }
      .two, .fields { grid-template-columns: 1fr; }
      .row { grid-template-columns: minmax(0, 1fr) auto 16px; gap: 10px; padding: 12px; }
      .thumbs { display: none; }
      .tabs { gap: 0; }
      .tabs button { padding: 10px 4px; font-size: 14px; flex: 1; justify-content: center; gap: 4px; }
      .hello { gap: 12px; }
      .logout { padding: 0 12px; }
    }
  `],
})
export class AccountPage implements OnInit {
  account = inject(AccountService);
  private api = inject(ApiService);
  private cart = inject(CartService);
  private payments = inject(PaymentService);
  private router = inject(Router);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  labels = LABELS;

  tab = signal<Tab>('orders');
  /** The tab in the address (?tab=…), so back returns to the tab before. */
  tabParam = input<string | undefined>(undefined, { alias: 'tab' });
  private route = inject(ActivatedRoute);
  private followAddress = effect(() => {
    const t = this.tabParam() as Tab;
    this.tab.set(TABS.includes(t) ? t : 'orders');
  }, { allowSignalWrites: true });

  go(t: Tab) {
    if (t === this.tab()) return;
    this.tab.set(t);
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: t === 'orders' ? null : t }, queryParamsHandling: 'merge', info: TAB });
  }
  orders = signal<Order[]>([]);
  loadingOrders = signal(true);
  open = signal<string | null>(null);
  addresses = signal<SavedAddress[]>([]);
  editing = signal<{ id: number | null } | null>(null);
  busy = signal(false);
  msg = signal<{ ok: boolean; text: string } | null>(null);

  form: AddressInput = { ...EMPTY_ADDRESS };
  profile = { name: '', email: '' };
  pw = { current: '', next: '' };

  ngOnInit() {
    const u = this.account.user();
    this.profile = { name: u?.name ?? '', email: u?.email ?? '' };
    this.account.orders().subscribe({
      next: o => { this.orders.set(o); this.loadingOrders.set(false); },
      error: () => this.loadingOrders.set(false),
    });
    this.loadAddresses();
  }

  initials() {
    return (this.account.user()?.name ?? '?').split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
  }

  itemsText(o: Order) {
    return o.items.map(i => `${this.i18n.itemName(i.productName)} ${i.size} × ${i.qty}`).join(', ');
  }

  /** Saved labels are English ('Home', 'Office'…); custom labels are shown as typed. */
  labelName(l: string): string {
    return this.tx().labels[l] || l;
  }

  statusKind(o: Order) {
    if (o.status === 'CANCELLED') return 'cancelled';
    if (o.paymentStatus !== 'PAID') return 'unpaid';
    if (o.status === 'DELIVERED') return 'done';
    return 'open';
  }

  statusLabel(o: Order) {
    if (o.status === 'CANCELLED') return this.i18n.status('CANCELLED');
    if (o.paymentStatus !== 'PAID') return this.tx().paymentPending;
    return this.i18n.status(o.status);
  }

  replace(o: Order) { this.orders.update(list => list.map(x => x.orderNo === o.orderNo ? o : x)); }

  async payNow(o: Order) {
    this.busy.set(true);
    this.msg.set(null);
    try {
      const checkout = await firstValueFrom(this.api.retryPayment(o.orderNo, o.phone));
      const paid = await this.payments.pay(checkout); // PhonePe leaves the page here
      this.replace(paid);
      this.flash(true, this.tx().paid(paid.orderNo));
    } catch (e) {
      this.flash(false, e instanceof PaymentCancelled ? this.tx().payCancelled : errorMessage(e));
    }
    this.busy.set(false);
  }

  async reorder(o: Order) {
    let products: Product[];
    try {
      products = await firstValueFrom(this.api.loadProducts());
    } catch (e) {
      return this.flash(false, errorMessage(e));
    }
    let added = 0;
    for (const it of o.items) {
      for (const p of products) {
        const v = p.variants.find(x => x.id === it.variantId);
        if (v && v.inStock && p.active !== false) { this.cart.add(p, v, it.qty); added++; }
      }
    }
    if (added) {
      this.cart.drawerOpen.set(true);
    } else {
      this.flash(false, this.tx().unavailable);
    }
  }

  // ---- addresses ----
  private loadAddresses() {
    this.account.addresses().subscribe({ next: a => this.addresses.set(a), error: e => this.flash(false, errorMessage(e)) });
  }

  newAddress() {
    const u = this.account.user();
    this.form = { ...EMPTY_ADDRESS, name: u?.name ?? '', phone: u?.phone ?? '', isDefault: this.addresses().length === 0 };
    this.editing.set({ id: null });
  }

  editAddress(a: SavedAddress) {
    const { id, ...rest } = a;
    this.form = { ...rest, label: rest.label ?? 'Home', city: rest.city ?? '' };
    this.editing.set({ id });
  }

  saveAddress() {
    const f = this.form;
    if (!f.name.trim() || !/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10)) || !f.address.trim() || !/^\d{6}$/.test(f.pincode.trim())) {
      return this.flash(false, this.tx().errAddress);
    }
    const id = this.editing()?.id;
    this.busy.set(true);
    (id ? this.account.updateAddress(id, f) : this.account.addAddress(f)).subscribe({
      next: () => { this.busy.set(false); this.editing.set(null); this.loadAddresses(); this.flash(true, this.tx().addressSaved); },
      error: e => { this.busy.set(false); this.flash(false, errorMessage(e)); },
    });
  }

  makeDefault(a: SavedAddress) {
    const { id, ...rest } = a;
    this.account.updateAddress(id, { ...rest, isDefault: true }).subscribe({
      next: () => this.loadAddresses(),
      error: e => this.flash(false, errorMessage(e)),
    });
  }

  removeAddress(a: SavedAddress) {
    const t = this.tx();
    const what = a.label ? this.labelName(a.label) : a.address;
    if (!confirm(t.confirmDelete(what))) return;
    this.account.deleteAddress(a.id).subscribe({
      next: () => this.loadAddresses(),
      error: e => this.flash(false, errorMessage(e)),
    });
  }

  // ---- profile ----
  saveProfile() {
    if (!this.profile.name.trim()) return this.flash(false, this.tx().errName);
    this.busy.set(true);
    this.account.updateProfile({ name: this.profile.name.trim(), email: this.profile.email.trim() || null }).subscribe({
      next: () => { this.busy.set(false); this.flash(true, this.tx().profileSaved); },
      error: e => { this.busy.set(false); this.flash(false, errorMessage(e)); },
    });
  }

  savePassword() {
    if (!this.pw.current || this.pw.next.length < 8) return this.flash(false, this.tx().errPw);
    this.busy.set(true);
    this.account.changePassword(this.pw.current, this.pw.next).subscribe({
      next: () => { this.busy.set(false); this.pw = { current: '', next: '' }; this.flash(true, this.tx().pwUpdated); },
      error: e => { this.busy.set(false); this.flash(false, errorMessage(e)); },
    });
  }

  logout() {
    this.account.logout();
    this.router.navigate(['/']);
  }

  private flash(ok: boolean, text: string) {
    this.msg.set({ ok, text });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
