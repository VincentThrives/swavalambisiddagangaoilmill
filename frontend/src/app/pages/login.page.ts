import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountService } from '../core/account.service';
import { errorMessage } from '../core/api.service';
import { SHOP } from '../core/models';
import { I18nService } from '../core/i18n.service';

const EN = {
  welcome: 'Welcome back', create: 'Create your account',
  subLogin: 'Log in to see your orders and saved addresses.', subRegister: 'Save your addresses and see all your orders in one place.',
  login: 'Log in', signup: 'Sign up', fullName: 'Full name', mobile: 'Mobile number', mobilePh: '10-digit mobile',
  email: 'Email', optional: '(optional)', password: 'Password',
  hidePw: 'Hide password', showPw: 'Show password', hide: 'Hide', show: 'Show', min8: 'At least 8 characters',
  wait: 'Please wait…', createAccount: 'Create account',
  forgot: ['Forgot your password? Call or WhatsApp us on ', " and we'll help."],
  noAccount: 'No account needed to order.', continueShopping: 'Continue shopping',
  errName: 'Please enter your name.', errPhone: 'Enter a valid 10-digit mobile number.',
  errPwLen: 'Password must be at least 8 characters.', errPw: 'Please enter your password.',
};
const KN: typeof EN = {
  welcome: 'ಮತ್ತೆ ಸ್ವಾಗತ', create: 'ನಿಮ್ಮ ಖಾತೆ ತೆರೆಯಿರಿ',
  subLogin: 'ನಿಮ್ಮ ಆರ್ಡರ್‌ಗಳು ಮತ್ತು ಉಳಿಸಿದ ವಿಳಾಸಗಳನ್ನು ನೋಡಲು ಲಾಗಿನ್ ಮಾಡಿ.', subRegister: 'ನಿಮ್ಮ ವಿಳಾಸಗಳನ್ನು ಉಳಿಸಿ, ಎಲ್ಲ ಆರ್ಡರ್‌ಗಳನ್ನು ಒಂದೇ ಕಡೆ ನೋಡಿ.',
  login: 'ಲಾಗಿನ್', signup: 'ಸೈನ್ ಅಪ್', fullName: 'ಪೂರ್ಣ ಹೆಸರು', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', mobilePh: '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
  email: 'ಇಮೇಲ್', optional: '(ಐಚ್ಛಿಕ)', password: 'ಪಾಸ್‌ವರ್ಡ್',
  hidePw: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆಮಾಡಿ', showPw: 'ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ', hide: 'ಮರೆಮಾಡಿ', show: 'ತೋರಿಸಿ', min8: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು',
  wait: 'ದಯವಿಟ್ಟು ಕಾಯಿರಿ…', createAccount: 'ಖಾತೆ ತೆರೆಯಿರಿ',
  forgot: ['ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿದ್ದೀರಾ? ', ' ಗೆ ಕರೆ ಅಥವಾ WhatsApp ಮಾಡಿ, ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.'],
  noAccount: 'ಆರ್ಡರ್ ಮಾಡಲು ಖಾತೆ ಬೇಕಿಲ್ಲ.', continueShopping: 'ಖರೀದಿ ಮುಂದುವರಿಸಿ',
  errName: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರು ನಮೂದಿಸಿ.', errPhone: 'ಸರಿಯಾದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.',
  errPwLen: 'ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳಿರಬೇಕು.', errPw: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ.',
};

/** Customer log in / create account (mobile number + password). */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @let t = tx();
    <div class="wrap page">
      <form class="card box reveal" (ngSubmit)="submit()" novalidate>
        <img [src]="shop.logo" alt="" width="60" height="60">
        <h1>{{ mode() === 'login' ? t.welcome : t.create }}</h1>
        <p class="sub">{{ mode() === 'login' ? t.subLogin : t.subRegister }}</p>

        <div class="tabs" role="tablist">
          <button type="button" role="tab" [class.on]="mode() === 'login'" (click)="switch('login')">{{ t.login }}</button>
          <button type="button" role="tab" [class.on]="mode() === 'register'" (click)="switch('register')">{{ t.signup }}</button>
        </div>

        @if (mode() === 'register') {
          <div class="field">
            <label for="n">{{ t.fullName }}</label>
            <input id="n" class="input" name="n" [(ngModel)]="name" autocomplete="name" maxlength="80">
          </div>
        }
        <div class="field">
          <label for="ph">{{ t.mobile }}</label>
          <div class="phone"><span>+91</span><input id="ph" class="input" name="ph" [(ngModel)]="phone" inputmode="numeric" maxlength="10" autocomplete="tel-national" [placeholder]="t.mobilePh"></div>
        </div>
        @if (mode() === 'register') {
          <div class="field">
            <label for="em">{{ t.email }} <small>{{ t.optional }}</small></label>
            <input id="em" class="input" type="email" name="em" [(ngModel)]="email" autocomplete="email">
          </div>
        }
        <div class="field">
          <label for="pw">{{ t.password }}</label>
          <div class="pw">
            <input id="pw" class="input" [type]="show() ? 'text' : 'password'" name="pw" [(ngModel)]="password"
                   [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" maxlength="72">
            <button type="button" class="eye" (click)="show.set(!show())" [attr.aria-label]="show() ? t.hidePw : t.showPw">{{ show() ? t.hide : t.show }}</button>
          </div>
          @if (mode() === 'register') { <small class="hint">{{ t.min8 }}</small> }
        </div>

        @if (error()) { <div class="alert alert-err">{{ error() }}</div> }
        <button class="btn btn-primary btn-lg btn-block" [disabled]="busy()">
          {{ busy() ? t.wait : mode() === 'login' ? t.login : t.createAccount }}
        </button>

        @if (mode() === 'login') {
          <p class="fine">{{ t.forgot[0] }}<a [href]="'tel:' + shop.phone">{{ shop.phone }}</a>{{ t.forgot[1] }}</p>
        }
        <p class="fine">{{ t.noAccount }} <a routerLink="/">{{ t.continueShopping }}</a></p>
      </form>
    </div>
  `,
  styles: [`
    .page { padding: 40px 0 70px; display: grid; place-items: center; }
    .box { width: min(440px, 100%); padding: 30px 28px; display: grid; gap: 14px; }
    .box > img { margin: 0 auto; border-radius: 50%; }
    h1 { font-size: 28px; color: var(--green-800); text-align: center; }
    .sub { color: var(--muted); text-align: center; margin-top: -8px; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; background: var(--sand); border-radius: 999px; padding: 4px; }
    .tabs button { border: 0; background: transparent; border-radius: 999px; height: 40px; font: 600 15px var(--sans); color: var(--muted); cursor: pointer; }
    .tabs button.on { background: #fff; color: var(--green-800); box-shadow: var(--shadow-sm); }
    .field small { font-weight: 400; }
    .phone, .pw { display: flex; }
    .phone span { display: grid; place-items: center; padding: 0 12px; background: var(--sand); border: 1.5px solid var(--line); border-right: 0; border-radius: 12px 0 0 12px; font-weight: 600; }
    .phone .input { border-radius: 0 12px 12px 0; }
    .pw .input { border-radius: 12px 0 0 12px; }
    .eye { border: 1.5px solid var(--line); border-left: 0; background: #fff; border-radius: 0 12px 12px 0; padding: 0 14px; font: 600 13px var(--sans); color: var(--green-600); cursor: pointer; white-space: nowrap; }
    .hint { color: var(--muted); }
    .fine { color: var(--muted); font-size: 13.5px; text-align: center; }
    .fine a { color: var(--green-600); text-decoration: underline; }
  `],
})
export class LoginPage {
  /** ?next=/account — where to go after logging in. */
  next = input<string>('');
  private account = inject(AccountService);
  private router = inject(Router);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  shop = SHOP;

  mode = signal<'login' | 'register'>('login');
  show = signal(false);
  busy = signal(false);
  error = signal<string | null>(null);
  name = '';
  phone = '';
  email = '';
  password = '';

  constructor() {
    if (this.account.loggedIn()) queueMicrotask(() => this.go());
  }

  switch(m: 'login' | 'register') {
    this.mode.set(m);
    this.error.set(null);
  }

  submit() {
    const t = this.tx();
    this.error.set(null);
    const phone = this.phone.replace(/\D/g, '').slice(-10);
    if (this.mode() === 'register' && !this.name.trim()) return this.error.set(t.errName);
    if (!/^[6-9]\d{9}$/.test(phone)) return this.error.set(t.errPhone);
    if (this.mode() === 'register' && this.password.length < 8) return this.error.set(t.errPwLen);
    if (!this.password) return this.error.set(t.errPw);

    this.busy.set(true);
    const req = this.mode() === 'login'
      ? this.account.login(phone, this.password)
      : this.account.register({ name: this.name.trim(), phone, email: this.email.trim() || null, password: this.password });
    req.subscribe({
      next: () => this.go(),
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }

  /** Only go to pages on this site after login. */
  private go() {
    const n = this.next();
    this.router.navigateByUrl(n && n.startsWith('/') && !n.startsWith('//') ? n : '/account', { replaceUrl: true }); // back skips the login page
  }
}
