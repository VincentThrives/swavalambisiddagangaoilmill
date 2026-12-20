import { AccountService } from './core/account.service';
import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { CartService } from './core/cart.service';
import { SHOP, ShopSettings, waLink } from './core/models';
import { ApiService } from './core/api.service';
import { BackService } from './core/back.service';
import { AssistantComponent } from './components/assistant.component';
import { IconComponent } from './components/icon.component';
import { CartDrawerComponent } from './components/cart-drawer.component';
import { InrPipe } from './core/inr.pipe';
import { BrandIconComponent } from './components/brand-icon.component';
import { I18nService } from './core/i18n.service';

const EN = {
  ticker: ['100% wood pressed', 'No chemicals, no refining', 'Free delivery above ₹2,500', 'Secure UPI & card payments', 'Fresh batch every day'],
  home: 'Home', brand: 'Swavalambi Siddaganga', brandSub: 'OIL MILL · TUMAKURU', est: 'EST. 2024',
  shopOils: 'Shop oils', story: 'Our story', track: 'Track order', bulk: 'Bulk orders',
  langLabel: 'Language', call: 'Call the mill', myAccount: 'My account', login: 'Log in', account: 'Account', openCart: 'Open cart',
  brandFull: 'Swavalambi Siddaganga Oil Mill', brandTag: 'TRADITIONAL WOOD PRESSED OILS',
  about: 'Pure edible oils pressed slowly in Tumakuru, the way our grandparents trusted. No chemicals, no refining, no shortcuts.',
  fShop: 'Shop', allOils: 'All oils', groundnut: 'Groundnut oil', sesame: 'Sesame oil', coconut: 'Coconut oil',
  fHelp: 'Help', trackYour: 'Track your order', bulkWholesale: 'Bulk & wholesale', faq: 'FAQ', waUs: 'WhatsApp us',
  waQuestion: 'Hello, I have a question about your oils.',
  fPolicies: 'Policies', shipping: 'Shipping & delivery', refund: 'Refund & cancellation', privacy: 'Privacy policy', terms: 'Terms & conditions',
  fVisit: 'Visit the mill', address: 'Near Small City Club Road, Sira Gate, TUDA Layout, Tumakuru, Karnataka 572106',
  payWith: 'Pay securely with', cards: 'Cards', netBanking: 'Net banking',
  rights: 'All rights reserved.', sTerms: 'Terms', sPrivacy: 'Privacy', sRefunds: 'Refunds', sShipping: 'Shipping', millLogin: 'Mill login',
  waOrder: 'Hello Siddaganga Oil Mill, I would like to order oil.', waOrderLabel: 'Order on WhatsApp',
  item: 'item', items: 'items', addFor: ['Add ', ' for free delivery'], freeUnlocked: 'Free delivery unlocked 🎉',
  checkout: 'Checkout', viewCart: 'View cart', askUs: 'Ask us',
};
const KN: typeof EN = {
  ticker: ['100% ಮರದ ಗಾಣದ ಎಣ್ಣೆ', 'ರಾಸಾಯನಿಕವಿಲ್ಲ, ರಿಫೈನ್ ಮಾಡಿಲ್ಲ', '₹2,500 ಮೇಲ್ಪಟ್ಟ ಆರ್ಡರ್‌ಗೆ ಉಚಿತ ಡೆಲಿವರಿ', 'ಸುರಕ್ಷಿತ UPI ಮತ್ತು ಕಾರ್ಡ್ ಪಾವತಿ', 'ಪ್ರತಿದಿನ ಹೊಸ ಬ್ಯಾಚ್'],
  home: 'ಮುಖಪುಟ', brand: 'ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ', brandSub: 'ಎಣ್ಣೆ ಗಾಣ · ತುಮಕೂರು', est: 'ಸ್ಥಾಪನೆ 2024',
  shopOils: 'ಎಣ್ಣೆಗಳು', story: 'ನಮ್ಮ ಕಥೆ', track: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್', bulk: 'ಬಲ್ಕ್ ಆರ್ಡರ್',
  langLabel: 'ಭಾಷೆ', call: 'ಗಾಣಕ್ಕೆ ಕರೆ ಮಾಡಿ', myAccount: 'ನನ್ನ ಖಾತೆ', login: 'ಲಾಗಿನ್', account: 'ಖಾತೆ', openCart: 'ಕಾರ್ಟ್ ತೆರೆಯಿರಿ',
  brandFull: 'ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ', brandTag: 'ಸಾಂಪ್ರದಾಯಿಕ ಮರದ ಗಾಣದ ಎಣ್ಣೆಗಳು',
  about: 'ನಮ್ಮ ಹಿರಿಯರು ನಂಬಿದ ರೀತಿಯಲ್ಲೇ ತುಮಕೂರಿನಲ್ಲಿ ನಿಧಾನವಾಗಿ ತೆಗೆದ ಶುದ್ಧ ಅಡುಗೆ ಎಣ್ಣೆಗಳು. ರಾಸಾಯನಿಕವಿಲ್ಲ, ರಿಫೈನ್ ಇಲ್ಲ, ಅಡ್ಡದಾರಿ ಇಲ್ಲ.',
  fShop: 'ಖರೀದಿ', allOils: 'ಎಲ್ಲ ಎಣ್ಣೆಗಳು', groundnut: 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ', sesame: 'ಎಳ್ಳೆಣ್ಣೆ', coconut: 'ತೆಂಗಿನ ಎಣ್ಣೆ',
  fHelp: 'ಸಹಾಯ', trackYour: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', bulkWholesale: 'ಬಲ್ಕ್ ಮತ್ತು ಸಗಟು', faq: 'ಪ್ರಶ್ನೋತ್ತರ', waUs: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್ ಮಾಡಿ',
  waQuestion: 'ನಮಸ್ಕಾರ, ನಿಮ್ಮ ಎಣ್ಣೆಗಳ ಬಗ್ಗೆ ನನಗೆ ಒಂದು ಪ್ರಶ್ನೆ ಇದೆ.',
  fPolicies: 'ನೀತಿಗಳು', shipping: 'ಶಿಪ್ಪಿಂಗ್ ಮತ್ತು ಡೆಲಿವರಿ', refund: 'ರಿಫಂಡ್ ಮತ್ತು ರದ್ದತಿ', privacy: 'ಗೌಪ್ಯತಾ ನೀತಿ', terms: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
  fVisit: 'ಗಾಣಕ್ಕೆ ಭೇಟಿ ನೀಡಿ', address: 'ಸ್ಮಾಲ್ ಸಿಟಿ ಕ್ಲಬ್ ರಸ್ತೆ ಹತ್ತಿರ, ಶಿರಾ ಗೇಟ್, ಟೂಡಾ ಲೇಔಟ್, ತುಮಕೂರು, ಕರ್ನಾಟಕ 572106',
  payWith: 'ಸುರಕ್ಷಿತ ಪಾವತಿ', cards: 'ಕಾರ್ಡ್', netBanking: 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್',
  rights: 'ಎಲ್ಲ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.', sTerms: 'ನಿಯಮಗಳು', sPrivacy: 'ಗೌಪ್ಯತೆ', sRefunds: 'ರಿಫಂಡ್', sShipping: 'ಶಿಪ್ಪಿಂಗ್', millLogin: 'ಗಾಣದ ಲಾಗಿನ್',
  waOrder: 'ನಮಸ್ಕಾರ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ, ನಾನು ಎಣ್ಣೆ ಆರ್ಡರ್ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ.', waOrderLabel: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ',
  item: 'ವಸ್ತು', items: 'ವಸ್ತುಗಳು', addFor: ['ಉಚಿತ ಡೆಲಿವರಿಗೆ ಇನ್ನೂ ', ' ಸೇರಿಸಿ'], freeUnlocked: 'ಉಚಿತ ಡೆಲಿವರಿ ಸಿಕ್ಕಿದೆ 🎉',
  checkout: 'ಚೆಕ್‌ಔಟ್', viewCart: 'ಕಾರ್ಟ್ ನೋಡಿ', askUs: 'ಕೇಳಿ',
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CartDrawerComponent, InrPipe, BrandIconComponent, AssistantComponent, IconComponent],
  template: `
    @let t = tx();
    @if (!isAdmin()) {
      <div class="ticker" aria-hidden="true">
        <div class="ticker-track">
          @for (n of [1, 2]; track n) {
            @for (m of t.ticker; track $index) { <span>{{ m }}</span><span>•</span> }
            <span class="kn">ಕಾಯಕವೇ ಕೈಲಾಸ</span><span>•</span>
          }
        </div>
      </div>

      <header class="top" [class.scrolled]="scrolled()">
        <div class="wrap bar">
          <a routerLink="/" class="brand" [attr.aria-label]="t.home">
            <img [src]="shop.logo" alt="" width="44" height="44">
            <span>
              <strong>{{ t.brand }}</strong>
              <small>{{ t.brandSub }}<span class="est"> · {{ t.est }}</span></small>
            </span>
          </a>
          <nav class="links">
            <a routerLink="/" fragment="oils">{{ t.shopOils }}</a>
            <a routerLink="/" fragment="story">{{ t.story }}</a>
            <a routerLink="/track" routerLinkActive="on">{{ t.track }}</a>
            <a routerLink="/contact" routerLinkActive="on">{{ t.bulk }}</a>
          </nav>
          <div class="actions">
            <div class="lang" role="group" [attr.aria-label]="t.langLabel">
              <button [class.on]="!i18n.isKn()" (click)="i18n.set('en')" lang="en" aria-label="English">EN</button>
              <button [class.on]="i18n.isKn()" (click)="i18n.set('kn')" lang="kn" aria-label="ಕನ್ನಡ"><span class="full">ಕನ್ನಡ</span><span class="short">ಕ</span></button>
            </div>
            <a class="call" [href]="'tel:' + shop.phone" [attr.aria-label]="t.call">
              <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/></svg>
              <span>{{ shop.phone }}</span>
            </a>
            <a class="acct" [routerLink]="account.loggedIn() ? '/account' : '/login'" routerLinkActive="on" [attr.aria-label]="account.loggedIn() ? t.myAccount : t.login">
              <svg viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0"/></svg>
              <span>{{ account.loggedIn() ? (account.firstName() || t.account) : t.login }}</span>
            </a>
            <button class="cart-btn" (click)="cart.drawerOpen.set(true)" [attr.aria-label]="t.openCart">
              <svg viewBox="0 0 24 24" width="22" height="22"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 21h.01M17 21h.01"/></svg>
              @if (cart.count() > 0) { <span class="badge">{{ cart.count() }}</span> }
            </button>
          </div>
        </div>
      </header>
    }

    <main><router-outlet /></main>

    @if (!isAdmin()) {
      <footer class="foot">
        <svg class="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V30c120-22 240-30 360-18s240 36 360 36 240-24 360-36 240-6 360 12v36Z" fill="var(--green-900)"/><path d="M0 30c120-22 240-30 360-18s240 36 360 36 240-24 360-36 240-6 360 12" fill="none" stroke="var(--gold-500)" stroke-width="2" opacity=".7"/></svg>
        <div class="wrap cols">
          <div>
            <div class="brand light">
              <img [src]="shop.logo" alt="" width="44" height="44">
              <span><strong>{{ t.brandFull }}</strong><small>{{ t.brandTag }}</small></span>
            </div>
            <p class="muted">{{ t.about }}</p>
            <p class="kn motto">ಕಾಯಕವೇ ಕೈಲಾಸ</p>
            <div class="lang foot-lang" role="group" [attr.aria-label]="t.langLabel">
              <button [class.on]="!i18n.isKn()" (click)="i18n.set('en')" lang="en">English</button>
              <button [class.on]="i18n.isKn()" (click)="i18n.set('kn')" lang="kn">ಕನ್ನಡ</button>
            </div>
          </div>
          <div>
            <h4>{{ t.fShop }}</h4>
            <a routerLink="/" fragment="oils">{{ t.allOils }}</a>
            <a routerLink="/oil/groundnut-oil">{{ t.groundnut }}</a>
            <a routerLink="/oil/gingelly-sesame-oil">{{ t.sesame }}</a>
            <a routerLink="/oil/coconut-oil">{{ t.coconut }}</a>
          </div>
          <div>
            <h4>{{ t.fHelp }}</h4>
            <a routerLink="/track">{{ t.trackYour }}</a>
            <a routerLink="/contact">{{ t.bulkWholesale }}</a>
            <a routerLink="/" fragment="faq">{{ t.faq }}</a>
            <a [href]="wa(t.waQuestion)" target="_blank" rel="noopener">{{ t.waUs }}</a>
          </div>
          <div>
            <h4>{{ t.fPolicies }}</h4>
            <a routerLink="/legal/shipping">{{ t.shipping }}</a>
            <a routerLink="/legal/refund">{{ t.refund }}</a>
            <a routerLink="/legal/privacy">{{ t.privacy }}</a>
            <a routerLink="/legal/terms">{{ t.terms }}</a>
          </div>
          <div>
            <h4>{{ t.fVisit }}</h4>
            <p class="muted">{{ t.address }}</p>
            <a class="ct" [href]="'tel:' + shop.phone"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>{{ shop.phone }}</a>
            <a class="ct" [href]="'mailto:' + shop.email"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>{{ emailUser }}&#64;<wbr>{{ emailDomain }}</span></a>
            <div class="social">
              <a [href]="shop.instagram" target="_blank" rel="noopener">Instagram</a>
              <a [href]="shop.facebook" target="_blank" rel="noopener">Facebook</a>
              <a [href]="shop.youtube" target="_blank" rel="noopener">YouTube</a>
            </div>
          </div>
        </div>
        <div class="wrap pays">
          <span>{{ t.payWith }}</span>
          <span class="pay"><app-brand-icon name="phonepe" [size]="18" /> PhonePe</span>
          <span class="pay"><app-brand-icon name="googlepay" [size]="22" /> Google Pay</span>
          <span class="pay">UPI</span><span class="pay">{{ t.cards }}</span><span class="pay">{{ t.netBanking }}</span>
        </div>
        <div class="wrap copy">
          <span>© {{ year }} {{ t.brandFull }}. {{ t.rights }}</span>
          <span class="legal">
            <a routerLink="/legal/terms">{{ t.sTerms }}</a> · <a routerLink="/legal/privacy">{{ t.sPrivacy }}</a> ·
            <a routerLink="/legal/refund">{{ t.sRefunds }}</a> · <a routerLink="/legal/shipping">{{ t.sShipping }}</a> ·
            <a routerLink="/admin">{{ t.millLogin }}</a>
          </span>
        </div>
      </footer>

      <!-- Floating assistant, above the WhatsApp button. The super admin can turn the assistant off; WhatsApp always stays. -->
      @if (settings()?.assistant !== false) {
        <button type="button" class="ask-fab" (click)="chat.set(true)" [hidden]="chat()" aria-haspopup="dialog"><app-icon name="chat" [size]="26" /><span>{{ t.askUs }}</span></button>
        @defer (when chat()) { <app-assistant [open]="chat()" [settings]="settings()" (closed)="chat.set(false)" /> }
      }
      <a class="wa-fab" [href]="wa(t.waOrder)" target="_blank" rel="noopener" [attr.aria-label]="t.waOrderLabel">
        <svg viewBox="0 0 32 32" width="28" height="28"><path fill="#fff" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.2-.5-.2-.7.1l-1 1.3c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6 0-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.3 3.6 5.7 5 2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5 0-.2-.3-.3-.6-.4Z"/></svg>
      </a>

      <!-- Sticky mobile cart bar: one tap to checkout from anywhere -->
      @if (cart.count() > 0 && !onCheckout()) {
        <div class="mbar">
          <div>
            <strong>{{ cart.count() }} {{ cart.count() > 1 ? t.items : t.item }} · {{ cart.subtotal() | inr }}</strong>
            <small>{{ cart.toFreeDelivery() > 0 ? t.addFor[0] + (cart.toFreeDelivery() | inr) + t.addFor[1] : t.freeUnlocked }}</small>
          </div>
          <a routerLink="/checkout" class="btn btn-gold">{{ t.checkout }} →</a>
        </div>
      }

      <app-cart-drawer />

      @if (cart.toast() && !chat()) {
        <div class="toast" role="status">✓ {{ cart.toast() }} <button (click)="cart.drawerOpen.set(true)">{{ t.viewCart }}</button></div>
      }
    }
  `,
  styles: [`
    .ticker { background: var(--green-900); color: var(--gold-300); font-size: 12.5px; font-weight: 600; letter-spacing: .06em; overflow: hidden; white-space: nowrap; }
    .ticker-track { display: inline-flex; gap: 22px; padding: 8px 0; animation: tick 40s linear infinite; }
    @keyframes tick { to { transform: translateX(-50%); } }
    .top { position: sticky; top: 0; z-index: 40; background: rgba(251, 247, 239, .86); backdrop-filter: saturate(1.4) blur(12px); border-bottom: 1px solid transparent; transition: border-color .2s, box-shadow .2s; }
    .top.scrolled { border-color: var(--line); box-shadow: 0 6px 20px -16px rgba(0,0,0,.3); }
    .bar { display: flex; align-items: center; gap: 24px; height: 70px; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { border-radius: 50%; background: #fff; }
    .brand strong { display: block; font-family: var(--serif); font-size: 17px; line-height: 1.1; color: var(--green-800); }
    .brand small { display: block; font-size: 10px; letter-spacing: .14em; color: var(--gold-600); font-weight: 700; }
    .brand.light strong { color: #fff; }
    .links { display: flex; white-space: nowrap; gap: 26px; margin-left: auto; font-weight: 500; font-size: 15px; }
    .links a { color: var(--ink); opacity: .82; transition: opacity .15s, color .15s; }
    .links a:hover, .links a.on { opacity: 1; color: var(--green-600); }
    .actions { display: flex; align-items: center; gap: 12px; }
    .lang { display: inline-flex; background: #fff; border: 1.5px solid var(--line); border-radius: 999px; padding: 3px; }
    .lang button { border: 0; background: transparent; padding: 5px 10px; border-radius: 999px; cursor: pointer; font: 700 12.5px var(--sans); color: var(--muted); transition: background .2s, color .2s; }
    .lang button.on { background: var(--green-700); color: #fff; }
    .lang .short { display: none; }
    .foot-lang { margin-top: 14px; background: rgba(255,255,255,.08); border-color: rgba(255,255,255,.18); }
    .foot-lang button { color: #dfe8e1; padding: 6px 14px; }
    .foot-lang button.on { background: var(--gold-500); color: var(--green-900); }
    .acct { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--green-700); padding: 8px 12px; border-radius: 999px; border: 1.5px solid var(--line); font-size: 14px; max-width: 150px; }
    .acct span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .acct:hover, .acct.on { border-color: var(--green-700); }
    .call { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--green-700); padding: 8px 12px; border-radius: 999px; background: var(--green-100); font-size: 14px; }
    .cart-btn { position: relative; width: 46px; height: 46px; border-radius: 50%; border: 0; background: var(--green-700); color: #fff; display: grid; place-items: center; cursor: pointer; transition: transform .15s; }
    .cart-btn:hover { transform: translateY(-1px); }
    .badge { position: absolute; top: -4px; right: -4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--gold-500); color: var(--green-900); font-size: 12px; font-weight: 800; display: grid; place-items: center; animation: pop .3s ease; }
    @keyframes pop { 50% { transform: scale(1.35); } }

    .foot { position: relative; background: radial-gradient(60% 80% at 100% 0%, rgba(217,164,65,.14), transparent 60%), var(--green-900); color: #dfe8e1; margin-top: 90px; padding: 50px 0 90px; }
    .wave { position: absolute; left: 0; right: 0; top: -58px; width: 100%; height: 60px; display: block; }
    .pays { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 34px; font-size: 13px; }
    .pays > span:first-child { color: var(--gold-300); font-weight: 600; margin-right: 4px; }
    .pay { display: inline-flex; align-items: center; gap: 6px; background: #fff; color: var(--ink); font-weight: 700; padding: 6px 12px; border-radius: 10px; font-size: 12.5px; }
    .cols { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.1fr 1.3fr; gap: 30px; }
    .copy .legal a:hover { color: #fff; text-decoration: underline; }
    .cols h4 { font-family: var(--sans); font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--gold-300); margin-bottom: 14px; }
    .cols a { display: block; padding: 4px 0; opacity: .85; }
    .cols a:hover { opacity: 1; color: #fff; }
    .cols a.ct { display: flex; align-items: flex-start; gap: 8px; }
    .cols a.ct svg { flex: none; margin-top: 3px; color: var(--gold-300); }
    .cols a.ct span { overflow-wrap: normal; min-width: 0; }
    .muted { opacity: .72; margin: 14px 0 8px; font-size: 14px; }
    .motto { color: var(--gold-300); font-size: 18px; }
    .social { display: flex; gap: 14px; margin-top: 8px; }
    .copy { display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,.1); margin-top: 40px; padding-top: 20px; font-size: 13px; opacity: .65; }

    .wa-fab { position: fixed; right: 20px; bottom: 22px; z-index: 45; width: 58px; height: 58px; border-radius: 50%; background: #25d366; display: grid; place-items: center; box-shadow: 0 12px 28px -8px rgba(37,211,102,.7); animation: pulse 2.6s infinite; }
    @keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(37,211,102,.45), 0 12px 28px -8px rgba(37,211,102,.7);} 50% { box-shadow: 0 0 0 12px rgba(37,211,102,0), 0 12px 28px -8px rgba(37,211,102,.7);} }

    .ask-fab { position: fixed; right: 20px; bottom: 92px; z-index: 45; height: 58px; padding: 0 22px 0 18px; border-radius: 999px; border: 2px solid var(--gold-500); background: var(--green-700); color: #fff; display: inline-flex; align-items: center; gap: 9px; font-weight: 700; font-size: 16px; cursor: pointer; box-shadow: 0 14px 30px -10px rgba(16,36,25,.75); transition: transform .15s; }
    .ask-fab[hidden] { display: none; }
    .ask-fab:hover { transform: translateY(-2px); }
    .ask-fab app-icon { color: var(--gold-300); }
    .ask-fab:focus-visible { outline: 3px solid var(--gold-500); outline-offset: 3px; }

    .mbar { display: none; }
    .toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 60; background: var(--green-900); color: #fff; padding: 12px 14px 12px 18px; border-radius: 999px; display: flex; align-items: center; gap: 14px; box-shadow: var(--shadow-lg); font-size: 14px; animation: toastIn .3s ease both; white-space: nowrap; }
    @keyframes toastIn { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .toast button { background: var(--gold-500); color: var(--green-900); border: 0; border-radius: 999px; padding: 6px 12px; font-weight: 700; cursor: pointer; }

    /* Small laptops: the Kannada menu is longer, so the phone number shrinks to its icon and the gaps close up. */
    @media (max-width: 1180px) { .call span { display: none; } .links { gap: 18px; } }
    @media (max-width: 1023px) {
      .links { display: none; }
      .call span { display: none; }
      .actions { margin-left: auto; }
      .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    }
    @media (max-width: 720px) {
      .bar { gap: 8px; height: 62px; }
      .brand img { width: 34px; height: 34px; }
      .brand { min-width: 0; flex: 1; }
      .brand > span { min-width: 0; }
      .brand { gap: 8px; }
      .brand strong { font-size: 13.5px; line-height: 1.12; white-space: normal; overflow-wrap: anywhere; }
      .brand small { margin-top: 2px; }
      .actions { gap: 6px; flex: none; }
      .cart-btn { width: 42px; height: 42px; }
      .brand small { font-size: 8.5px; letter-spacing: .1em; white-space: nowrap; }
      .brand small .est { display: none; }
      .call { padding: 8px; }
      .acct { padding: 8px; } .acct span { display: none; }
      .lang button { padding: 5px 8px; font-size: 12px; }
      .lang .full { display: none; } .lang .short { display: inline; }
      .mbar { display: flex; position: fixed; left: 10px; right: 10px; bottom: 10px; z-index: 50; background: var(--green-900); color: #fff; border-radius: 18px; padding: 10px 10px 10px 16px; align-items: center; justify-content: space-between; gap: 10px; box-shadow: var(--shadow-lg); animation: rise .3s ease both; }
      .mbar > div { min-width: 0; }
      .mbar strong { display: block; font-size: 15px; }
      .mbar .btn { flex: none; white-space: nowrap; padding: 0 16px; }
      .mbar small { display: block; font-size: 12px; color: var(--gold-300); }
      .wa-fab { bottom: 90px; width: 52px; height: 52px; }
      .ask-fab { right: 16px; bottom: 152px; width: 60px; height: 60px; padding: 0; flex-direction: column; justify-content: center; gap: 1px; font-size: 11px; line-height: 1.1; }
      .toast { bottom: 92px; left: 10px; right: 10px; transform: none; animation: rise .3s ease both; white-space: normal; justify-content: space-between; border-radius: 16px; font-size: 13.5px; }
      .toast button { flex: none; }
      .cols { grid-template-columns: minmax(0, 1fr); gap: 26px; }
      .copy { flex-direction: column; gap: 6px; }
    }
  `],
})
export class AppComponent {
  readonly emailUser = SHOP.email.split('@')[0];
  readonly emailDomain = SHOP.email.split('@')[1];
  cart = inject(CartService);
  account = inject(AccountService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  shop = SHOP;
  year = new Date().getFullYear();
  scrolled = signal(false);
  isAdmin = signal(false);
  onCheckout = signal(false);
  wa = waLink;
  chat = signal(false);
  settings = signal<ShopSettings | null>(null);

  constructor() {
    inject(ApiService).settings().subscribe({ next: s => this.settings.set(s), error: () => { /* the usual prices and the assistant stay */ } });
    const back = inject(BackService);
    back.layer(this.cart.drawerOpen, () => this.cart.drawerOpen.set(false));
    back.layer(this.chat, () => this.chat.set(false));
    const router = inject(Router);
    router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      const url = (e as NavigationEnd).urlAfterRedirects;
      this.isAdmin.set(/^\/(admin|super[-_]?admin)/.test(url));
      this.onCheckout.set(url.startsWith('/checkout') || url.startsWith('/order/'));
      this.cart.drawerOpen.set(false);
      this.cart.toast.set(null);
    });
    addEventListener('scroll', () => this.scrolled.set(scrollY > 8), { passive: true });
  }
}
