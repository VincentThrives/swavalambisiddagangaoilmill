import { Component, ElementRef, Injector, OnDestroy, OnInit, afterNextRender, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AccountService } from '../core/account.service';
import { ApiService } from '../core/api.service';
import { Answer, Talk, aloud, answer, langOf, oilName } from '../core/assistant';
import { CartService, DELIVERY_FEE, FREE_DELIVERY_ABOVE } from '../core/cart.service';
import { CdnPipe } from '../core/cdn.pipe';
import { I18nService, Lang } from '../core/i18n.service';
import { InrPipe } from '../core/inr.pipe';
import { Order, Product, SHOP, ShopSettings, Variant, waLink } from '../core/models';
import { OilArtPipe } from '../core/oil-art';
import { VoiceProblem, VoiceService } from '../core/voice.service';
import { IconComponent } from './icon.component';

const EN = {
  title: 'Ask the mill', sub: 'Oils, prices and orders', close: 'Close', call: 'Call the mill', whatsapp: 'WhatsApp',
  voiceOn: 'Spoken answers are on', voiceOff: 'Spoken answers are off', language: 'Language',
  hello: 'Namaste! 🙏 Ask me about our oils, prices, delivery or your order.', helloMic: 'Type, or tap the mic and speak.',
  tips: ['Today\'s prices', 'Best oil for deep frying', 'Track my order', 'Delivery charge', 'Bulk order'],
  type: 'Type your question', send: 'Send', mic: 'Speak', stop: 'Finish speaking', listening: 'Listening…', cancel: 'Cancel',
  add: 'Add', sold: 'Sold out', checkout: 'Checkout', openCart: 'Open cart', total: 'Cart total',
  orderNo: 'Order number', orderPh: 'SSO-261220-1234', mobile: 'Mobile number', check: 'Check order', checking: 'Checking…',
  name: 'Your name', need: 'What do you need?', sendMill: 'Send to the mill', sending: 'Sending…',
  sent: 'Thank you. The mill has your request and will call you.',
  badPhone: 'Please enter a 10-digit mobile number.', badOrder: 'Please enter the order number, for example SSO-261220-1234.', fill: 'Please fill in every box.',
  noOrder: 'No order matches that order number and mobile number. Please check both.', noServer: 'I could not reach the shop. Please try again in a minute.',
  status: (no: string, s: string) => `Order ${no}: ${s}.`, unpaid: 'It is not paid yet. Open it to pay.', seeOrder: 'See the full order',
  yourLast: 'This is your latest order.',
  problem: {
    blocked: 'The mic is blocked. Allow it in your browser\'s site settings, or type your question.',
    language: 'This phone cannot listen in this language. Please type your question.',
    silent: 'I did not hear anything. Tap the mic and try again.',
    noMic: 'No mic was found. Please type your question.',
    failed: 'Listening did not work. Please try again, or type your question.',
  } as Record<VoiceProblem, string>,
  noVoice: 'This device has no voice for this language, so answers are shown as text.',
  note: 'When you use the mic, your browser turns your voice into text. We do not keep recordings.',
};
const KN: typeof EN = {
  title: 'ಗಾಣವನ್ನು ಕೇಳಿ', sub: 'ಎಣ್ಣೆ, ಬೆಲೆ ಮತ್ತು ಆರ್ಡರ್', close: 'ಮುಚ್ಚಿ', call: 'ಗಾಣಕ್ಕೆ ಕರೆ ಮಾಡಿ', whatsapp: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್',
  voiceOn: 'ಧ್ವನಿ ಉತ್ತರ ಆನ್ ಇದೆ', voiceOff: 'ಧ್ವನಿ ಉತ್ತರ ಆಫ್ ಇದೆ', language: 'ಭಾಷೆ',
  hello: 'ನಮಸ್ಕಾರ! 🙏 ಎಣ್ಣೆ, ಬೆಲೆ, ಡೆಲಿವರಿ ಅಥವಾ ನಿಮ್ಮ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕೇಳಿ.', helloMic: 'ಟೈಪ್ ಮಾಡಿ, ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ.',
  tips: ['ಇಂದಿನ ಬೆಲೆ', 'ಕರಿಯಲು ಯಾವ ಎಣ್ಣೆ ಒಳ್ಳೆಯದು', 'ನನ್ನ ಆರ್ಡರ್ ಎಲ್ಲಿದೆ', 'ಡೆಲಿವರಿ ಶುಲ್ಕ', 'ಬಲ್ಕ್ ಆರ್ಡರ್'],
  type: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಟೈಪ್ ಮಾಡಿ', send: 'ಕಳುಹಿಸಿ', mic: 'ಮಾತನಾಡಿ', stop: 'ಮಾತು ಮುಗಿಸಿ', listening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ…', cancel: 'ರದ್ದು',
  add: 'ಸೇರಿಸಿ', sold: 'ಖಾಲಿ', checkout: 'ಚೆಕ್‌ಔಟ್', openCart: 'ಕಾರ್ಟ್ ತೆರೆಯಿರಿ', total: 'ಕಾರ್ಟ್ ಮೊತ್ತ',
  orderNo: 'ಆರ್ಡರ್ ಸಂಖ್ಯೆ', orderPh: 'SSO-261220-1234', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', check: 'ಆರ್ಡರ್ ನೋಡಿ', checking: 'ನೋಡುತ್ತಿದ್ದೇನೆ…',
  name: 'ನಿಮ್ಮ ಹೆಸರು', need: 'ನಿಮಗೆ ಏನು ಬೇಕು?', sendMill: 'ಗಾಣಕ್ಕೆ ಕಳುಹಿಸಿ', sending: 'ಕಳುಹಿಸುತ್ತಿದೆ…',
  sent: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವಿನಂತಿ ಗಾಣಕ್ಕೆ ತಲುಪಿದೆ, ಅವರು ಕರೆ ಮಾಡುತ್ತಾರೆ.',
  badPhone: '10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.', badOrder: 'ಆರ್ಡರ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ, ಉದಾಹರಣೆಗೆ SSO-261220-1234.', fill: 'ಎಲ್ಲ ವಿವರಗಳನ್ನು ತುಂಬಿ.',
  noOrder: 'ಈ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆಗೆ ಆರ್ಡರ್ ಸಿಗಲಿಲ್ಲ. ಎರಡನ್ನೂ ಪರಿಶೀಲಿಸಿ.', noServer: 'ಸಂಪರ್ಕ ಸಿಗಲಿಲ್ಲ. ಒಂದು ನಿಮಿಷದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  status: (no, s) => `ಆರ್ಡರ್ ${no}: ${s}.`, unpaid: 'ಇನ್ನೂ ಪಾವತಿ ಆಗಿಲ್ಲ. ಪಾವತಿಸಲು ಆರ್ಡರ್ ತೆರೆಯಿರಿ.', seeOrder: 'ಪೂರ್ಣ ಆರ್ಡರ್ ನೋಡಿ',
  yourLast: 'ಇದು ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಆರ್ಡರ್.',
  problem: {
    blocked: 'ಮೈಕ್ ಬಳಸಲು ಅನುಮತಿ ಇಲ್ಲ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ನಲ್ಲಿ ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    language: 'ಈ ಫೋನ್ ಕನ್ನಡವನ್ನು ಕೇಳಿ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಆಗುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    silent: 'ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    noMic: 'ಮೈಕ್ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.',
    failed: 'ಧ್ವನಿ ಕೆಲಸ ಮಾಡಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
  },
  noVoice: 'ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ, ಆದ್ದರಿಂದ ಉತ್ತರಗಳನ್ನು ಬರಹದಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
  note: 'ಮೈಕ್ ಬಳಸಿದಾಗ ನಿಮ್ಮ ಬ್ರೌಸರ್ ಧ್ವನಿಯನ್ನು ಬರಹವಾಗಿ ಬದಲಿಸುತ್ತದೆ. ನಾವು ಧ್ವನಿಯನ್ನು ಉಳಿಸುವುದಿಲ್ಲ.',
};

interface Msg extends Partial<Omit<Answer, 'talk'>> {
  id: number;
  me: boolean;
  say: string;
  lang: Lang;
  order?: Order;
  /** The customer's own words, for the WhatsApp button. */
  question?: string;
}

/** Chat and voice assistant: the answers come from core/assistant.ts, the listening and speaking from the browser. */
@Component({
  selector: 'app-assistant',
  standalone: true,
  imports: [FormsModule, RouterLink, CdnPipe, InrPipe, OilArtPipe, IconComponent],
  template: `
    @let t = tx();
    @if (open()) {
      <section class="box" role="dialog" [attr.aria-label]="t.title" (keydown.escape)="shut()">
        <header>
          <img [src]="shop.logo" alt="" width="40" height="40">
          <div><h2>{{ t.title }}</h2><small>{{ t.sub }}</small></div>
          <div class="lang" role="group" [attr.aria-label]="t.language">
            <button type="button" [class.on]="!i18n.isKn()" [attr.aria-pressed]="!i18n.isKn()" (click)="setLang('en')" lang="en" aria-label="English">EN</button>
            <button type="button" [class.on]="i18n.isKn()" [attr.aria-pressed]="i18n.isKn()" (click)="setLang('kn')" lang="kn" aria-label="ಕನ್ನಡ">ಕ</button>
          </div>
          @if (voice.canListen()) {
            <button type="button" class="ib" (click)="voice.setAloud(!voice.aloud())" [attr.aria-pressed]="voice.aloud()" [attr.aria-label]="voice.aloud() ? t.voiceOn : t.voiceOff" [title]="voice.aloud() ? t.voiceOn : t.voiceOff">
              <app-icon [name]="voice.aloud() ? 'speaker' : 'mute'" [size]="20" />
            </button>
          }
          <button type="button" class="ib" (click)="shut()" [attr.aria-label]="t.close"><app-icon name="x" [size]="20" /></button>
        </header>

        <div class="log" #log role="log" aria-live="polite">
          <div class="msg">{{ t.hello }} @if (voice.canListen()) { {{ t.helloMic }} }</div>

          @for (m of msgs(); track m.id) {
            @if (m.me) { <div class="msg me" [lang]="m.lang">{{ m.say }}</div> }
            @else {
              <div class="turn">
                <div class="msg" [lang]="m.lang">{{ m.say }}</div>
                @if (m.oils?.length) {
                  <div class="oils" [class.many]="m.oils!.length > 2">
                    @for (p of m.oils; track p.id) {
                      <article>
                        <a [routerLink]="['/oil', p.slug]" (click)="leave()"><img [src]="p.imageUrl | cdn: 70 : (p | oilArt)" alt="" loading="lazy"><b>{{ nameOf(p, m.lang) }}</b></a>
                        @for (v of p.variants; track v.id) {
                          <div class="size"><span>{{ v.size }} <strong>{{ v.price | inr }}</strong></span>
                            @if (v.inStock) {
                              <button type="button" (click)="add(p, v)" [attr.aria-label]="t.add + ' ' + nameOf(p, m.lang) + ' ' + v.size">{{ t.add }}@if (cart.qtyOf(v.id); as n) { <i>{{ n }}</i> }</button>
                            } @else { <em>{{ t.sold }}</em> }
                          </div>
                        }
                      </article>
                    }
                  </div>
                }
                @if ((m.cart || m.oils?.length) && cart.count() && m.id === lastId()) {
                  <div class="card cartbar"><span>{{ t.total }} <strong>{{ cart.subtotal() | inr }}</strong></span>
                    <button type="button" class="soft" (click)="openCart()">{{ t.openCart }}</button>
                    <a class="go" routerLink="/checkout" (click)="leave()">{{ t.checkout }}</a></div>
                }
                @if (m.order; as o) {
                  <a class="more" routerLink="/track" [queryParams]="{ no: o.orderNo }" (click)="leave()">{{ t.seeOrder }} →</a>
                }
                @if (m.form && m.id === lastId()) {
                  <form class="card form" (ngSubmit)="m.form === 'track' ? track() : bulk()" novalidate>
                    @if (m.form === 'track') {
                      <label>{{ t.orderNo }}<input class="input" name="no" [(ngModel)]="f.orderNo" [placeholder]="t.orderPh" autocapitalize="characters" autocomplete="off" maxlength="20"></label>
                    } @else {
                      <label>{{ t.name }}<input class="input" name="name" [(ngModel)]="f.name" autocomplete="name" maxlength="80"></label>
                    }
                    <label>{{ t.mobile }}<input class="input" name="phone" type="tel" inputmode="numeric" [(ngModel)]="f.phone" autocomplete="tel" maxlength="16"></label>
                    @if (m.form === 'bulk') {
                      <label>{{ t.need }}<textarea class="input" name="need" rows="2" [(ngModel)]="f.need" maxlength="1000"></textarea></label>
                    }
                    @if (formError(); as e) { <p class="bad" role="alert">{{ e }}</p> }
                    <button class="go" [disabled]="busy()">{{ m.form === 'track' ? (busy() ? t.checking : t.check) : (busy() ? t.sending : t.sendMill) }}</button>
                  </form>
                }
                @if (m.contact) {
                  <div class="acts">
                    <a class="wa" [href]="wa(m.question ?? '')" target="_blank" rel="noopener">{{ t.whatsapp }}</a>
                    <a class="soft" [href]="'tel:' + shop.phone">{{ t.call }}</a>
                  </div>
                }
                @if (m.link; as l) {
                  @if (l.path.startsWith('http')) { <a class="more" [href]="l.path" target="_blank" rel="noopener">{{ l.text }} →</a> }
                  @else { <a class="more" [routerLink]="l.path" (click)="leave()">{{ l.text }} →</a> }
                }
              </div>
            }
          }
          @if (notice(); as n) { <p class="notice" role="status">{{ n }}</p> }
        </div>

        @if (voice.listening()) {
          <div class="hear" role="status">
            <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            <p>{{ voice.heard() || t.listening }}</p>
            <button type="button" class="soft" (click)="voice.cancel()">{{ t.cancel }}</button>
            <button type="button" class="mic on" (click)="voice.finish()" [attr.aria-label]="t.stop"><app-icon name="check" [size]="24" /></button>
          </div>
        } @else {
          @if (!msgs().length || !lastHasForm()) {
            <div class="tips">@for (c of t.tips; track c) { <button type="button" (click)="ask(c)">{{ c }}</button> }</div>
          }
          <form class="type" (ngSubmit)="ask(text)">
            <input #box class="input" name="q" [(ngModel)]="text" [placeholder]="t.type" [attr.aria-label]="t.type" autocomplete="off" enterkeyhint="send" maxlength="300">
            @if (text.trim() || !voice.canListen()) {
              <button class="mic send" [attr.aria-label]="t.send" [disabled]="!text.trim()"><app-icon name="send" [size]="22" /></button>
            } @else {
              <button type="button" class="mic" (click)="speak()" [attr.aria-label]="t.mic"><app-icon name="mic" [size]="24" /></button>
            }
          </form>
          @if (voice.canListen()) { <small class="note">{{ t.note }}</small> }
        }
      </section>
    }
  `,
  styles: [`
    .box { position: fixed; right: 20px; bottom: 20px; z-index: 55; width: min(410px, calc(100vw - 40px)); height: min(660px, calc(100dvh - 40px)); display: flex; flex-direction: column; background: var(--cream); border-radius: 24px; overflow: hidden; box-shadow: 0 30px 70px -15px rgba(16,36,25,.5), 0 0 0 1px rgba(16,36,25,.08); animation: up .28s cubic-bezier(.2,.8,.3,1) both; }
    @keyframes up { from { opacity: 0; transform: translateY(24px) scale(.98); } }
    header { display: flex; align-items: center; gap: 8px; padding: 12px 10px 12px 14px; color: #fff; background: radial-gradient(90% 160% at 100% 0%, rgba(217,164,65,.4), transparent 60%), var(--green-800); }
    header img { border-radius: 50%; background: #fff; flex: none; }
    header > div:nth-child(2) { flex: 1; min-width: 0; }
    h2 { font-size: 18px; }
    header small { color: var(--gold-300); font-size: 12px; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lang { display: inline-flex; background: rgba(255,255,255,.14); border-radius: 999px; padding: 3px; flex: none; }
    .lang button { border: 0; background: transparent; color: #fff; min-width: 32px; height: 30px; border-radius: 999px; font-weight: 700; font-size: 12.5px; cursor: pointer; }
    .lang button.on { background: var(--gold-500); color: var(--green-900); }
    .ib { width: 38px; height: 38px; border: 0; border-radius: 50%; background: transparent; color: #fff; cursor: pointer; display: grid; place-items: center; flex: none; }
    .ib:hover { background: rgba(255,255,255,.14); }
    .log { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px 14px; display: flex; flex-direction: column; gap: 12px; }
    .msg { align-self: flex-start; max-width: 88%; background: #fff; border: 1px solid var(--line); border-radius: 18px 18px 18px 5px; padding: 10px 14px; font-size: 15px; line-height: 1.5; overflow-wrap: anywhere; }
    .msg.me { align-self: flex-end; background: var(--green-700); border-color: var(--green-700); color: #fff; border-radius: 18px 18px 5px 18px; }
    .turn { display: grid; gap: 9px; justify-items: start; min-width: 0; animation: up .25s ease both; }
    .oils { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; width: 100%; }
    article { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 9px; display: grid; gap: 7px; align-content: start; min-width: 0; }
    article a { display: flex; align-items: center; gap: 8px; font-size: 13.5px; line-height: 1.25; color: var(--green-800); min-width: 0; }
    article a b { min-width: 0; overflow-wrap: anywhere; }
    article img { width: 42px; height: 50px; object-fit: cover; border-radius: 9px; flex: none; }
    .size { display: flex; align-items: center; justify-content: space-between; gap: 4px; font-size: 12.5px; color: var(--muted); }
    .size strong { color: var(--ink); font-size: 14px; display: block; }
    .size button { border: 0; background: var(--gold-500); color: var(--green-900); font-weight: 700; font-size: 13px; min-height: 36px; padding: 0 12px; border-radius: 999px; cursor: pointer; flex: none; }
    .size button i { font-style: normal; background: var(--green-900); color: #fff; border-radius: 999px; padding: 1px 6px; font-size: 11px; margin-left: 3px; }
    .size em { font-style: normal; font-size: 12px; color: var(--red); font-weight: 600; }
    .card { background: #fff; border: 1px solid var(--line); border-radius: 16px; width: 100%; }
    .cartbar { display: flex; align-items: center; gap: 8px; padding: 10px 12px; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
    .cartbar span { flex: 1; min-width: 90px; } .cartbar strong { display: block; color: var(--ink); font-size: 16px; }
    .form { padding: 14px; display: grid; gap: 10px; }
    .form label { display: grid; gap: 4px; font-size: 13px; font-weight: 600; color: var(--green-800); }
    .form .input { width: 100%; font-size: 16px; font-weight: 400; }
    .bad { color: var(--red); font-size: 13.5px; margin: 0; }
    .go, .soft, .wa { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 16px; border-radius: 999px; font-weight: 700; font-size: 14px; border: 0; cursor: pointer; }
    .go { background: var(--green-700); color: #fff; } .go:disabled { opacity: .6; }
    .soft { background: var(--green-100); color: var(--green-800); }
    .wa { background: #1da851; color: #fff; }
    .acts { display: flex; gap: 8px; flex-wrap: wrap; }
    .more { font-weight: 700; font-size: 14px; color: var(--green-600); padding: 4px 2px; }
    .notice { margin: 0; align-self: center; text-align: center; font-size: 13px; color: #7a5a14; background: var(--gold-100); padding: 8px 14px; border-radius: 12px; }
    .tips { display: flex; gap: 7px; overflow-x: auto; padding: 8px 14px 2px; scrollbar-width: none; flex: none; }
    .tips::-webkit-scrollbar { display: none; }
    .tips button { flex: none; border: 1.5px solid var(--gold-500); background: #fff; color: var(--green-800); border-radius: 999px; min-height: 38px; padding: 0 14px; font-size: 13.5px; font-weight: 600; cursor: pointer; }
    .tips button:hover { background: var(--gold-100); }
    .type { display: flex; gap: 8px; padding: 10px 14px 8px; flex: none; }
    .type .input { flex: 1; min-width: 0; height: 50px; border-radius: 999px; padding: 0 18px; font-size: 16px; }
    .mic { width: 50px; height: 50px; flex: none; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer; background: var(--gold-500); color: var(--green-900); box-shadow: 0 8px 18px -8px rgba(184,132,42,.9); }
    .mic.send, .mic.on { background: var(--green-700); color: #fff; } .mic:disabled { opacity: .45; box-shadow: none; }
    .note { padding: 0 18px 10px; font-size: 11.5px; line-height: 1.4; color: var(--muted); text-align: center; flex: none; }
    .hear { display: flex; align-items: center; gap: 10px; padding: 16px 14px; background: var(--gold-100); border-top: 1px solid var(--gold-300); flex: none; }
    .hear p { flex: 1; min-width: 0; margin: 0; font-size: 15px; font-weight: 600; overflow-wrap: anywhere; max-height: 4.5em; overflow-y: auto; }
    .wave { display: flex; gap: 3px; align-items: center; height: 30px; flex: none; }
    .wave i { width: 4px; height: 100%; border-radius: 4px; background: var(--green-600); animation: wv 1s ease-in-out infinite; }
    .wave i:nth-child(2), .wave i:nth-child(4) { animation-delay: .15s; } .wave i:nth-child(3) { animation-delay: .3s; }
    @keyframes wv { 0%, 100% { transform: scaleY(.25); } 50% { transform: scaleY(1); } }
    button:focus-visible, a:focus-visible { outline: 3px solid var(--gold-500); outline-offset: 2px; }
    @media (max-width: 720px) { .box { right: 0; left: 0; bottom: 0; width: auto; height: min(88dvh, 760px); border-radius: 24px 24px 0 0; padding-bottom: env(safe-area-inset-bottom); } }
    @media (max-width: 380px) { header > img { display: none; } }
    @media (prefers-reduced-motion: reduce) { .box, .turn, .wave i { animation: none; } }
  `],
})
export class AssistantComponent implements OnInit, OnDestroy {
  open = input(false);
  settings = input<ShopSettings | null>(null);
  closed = output<void>();

  private injector = inject(Injector);
  private api = inject(ApiService);
  private account = inject(AccountService);
  cart = inject(CartService);
  i18n = inject(I18nService);
  voice = inject(VoiceService);
  tx = this.i18n.dict(EN, KN);
  shop = SHOP;
  nameOf = oilName;

  msgs = signal<Msg[]>([]);
  notice = signal<string | null>(null);
  formError = signal<string | null>(null);
  busy = signal(false);
  text = '';
  f = { orderNo: '', name: '', phone: '', need: '' };
  private products: Product[] = [];
  private talk: Talk = {};
  private ids = 0;
  private saidNoVoice = false;
  /** The last question was spoken, so its answer is read aloud, also when it arrives later. */
  private spoken = false;
  private log = viewChild<ElementRef<HTMLElement>>('log');
  private box = viewChild<ElementRef<HTMLInputElement>>('box');

  constructor() {
    effect(() => {
      if (this.open()) untracked(() => setTimeout(() => { this.down(); if (!this.narrow()) this.box()?.nativeElement.focus(); }));
      else untracked(() => this.quiet());
    }, { allowSignalWrites: true });
  }
  ngOnInit() { this.load(); }
  ngOnDestroy() { this.quiet(); }

  private load() { this.api.loadProducts().subscribe({ next: p => this.products = p, error: () => {} }); }
  private narrow() { return matchMedia('(max-width: 720px)').matches; }
  private quiet() { this.voice.cancel(); this.voice.hush(); }

  lastId() { return this.msgs().at(-1)?.id; }
  /** A form shows only while it is the newest message, so old ones never pile up. */
  lastHasForm() { return !!this.msgs().at(-1)?.form; }

  wa(question: string) { return waLink(question || (this.i18n.isKn() ? 'ನಮಸ್ಕಾರ, ನನಗೆ ಒಂದು ಪ್ರಶ್ನೆ ಇದೆ.' : 'Hello, I have a question.')); }

  shut() { this.closed.emit(); }
  /** A link was followed: on a phone the chat covers the page, so it closes. */
  leave() { if (this.narrow()) this.shut(); }
  openCart() { this.shut(); this.cart.drawerOpen.set(true); }
  setLang(l: Lang) { this.quiet(); this.notice.set(null); this.i18n.set(l); }

  add(p: Product, v: Variant) { this.cart.add(p, v); }

  speak() {
    this.notice.set(null);
    this.voice.listen(this.i18n.lang(), said => this.ask(said, true), why => { this.notice.set(this.tx().problem[why]); this.down(); });
  }

  ask(text: string, spoken = false) {
    const question = text.trim();
    if (!question) return;
    this.text = '';
    this.spoken = spoken;
    this.voice.hush();
    this.notice.set(null);
    if (!this.products.length) this.load();
    this.msgs.update(m => [...m, { id: ++this.ids, me: true, say: question, lang: langOf(question, this.i18n.lang()) }]);

    const set = this.settings();
    const a = answer(question, this.i18n.lang(), {
      products: this.products,
      freeAbove: set?.freeDeliveryAbove ?? FREE_DELIVERY_ABOVE,
      fee: set?.deliveryFee ?? DELIVERY_FEE,
      online: set?.onlinePayments ?? true,
    }, this.talk);
    this.talk = a.talk;
    if (a.setLang) this.i18n.set(a.setLang);
    if (a.add) this.cart.add(a.add.p, a.add.v, a.add.qty);
    if (a.missed) this.api.missedQuestion(question).subscribe({ error: () => { /* only for the mill's list */ } });
    if (a.form) this.startForm(a, question);
    this.say({ ...a, question });

    if (a.form === 'track') {
      if (this.f.orderNo && a.phone) this.track();
      else if (!a.orderNo && !a.phone && this.account.loggedIn()) this.showLatest();
    }
  }

  private startForm(a: Answer, question: string) {
    const me = this.account.user();
    this.formError.set(null);
    this.f = {
      // "SSO-…" first and the mobile number in the next message both end up in the form.
      orderNo: a.orderNo ?? this.f.orderNo,
      phone: a.phone ?? (this.f.phone || me?.phone || ''),
      name: this.f.name || me?.name || '',
      need: a.form === 'bulk' ? question : '',
    };
  }

  private say(m: Omit<Msg, 'id' | 'me'>) {
    this.msgs.update(l => [...l, { ...m, id: ++this.ids, me: false }]);
    if (this.spoken && this.voice.aloud() && !this.voice.speak(aloud(m.say, m.lang), m.lang) && !this.saidNoVoice) {
      this.saidNoVoice = true;
      this.notice.set(this.tx().noVoice);
    }
    this.down();
  }

  /** Shows the newest question with its answer below it; a long answer is then read from its start. */
  private down() {
    afterNextRender(() => {
      const l = this.log()?.nativeElement;
      if (!l) return;
      const asked = Array.from(l.querySelectorAll<HTMLElement>('.me')).at(-1);
      l.scrollTop = asked && !this.notice() ? asked.offsetTop - l.offsetTop - 12 : l.scrollHeight;
    }, { injector: this.injector });
  }

  private static mobile(raw: string): string | null {
    const d = raw.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }

  track() {
    const t = this.tx();
    const no = this.f.orderNo.trim().toUpperCase();
    const phone = AssistantComponent.mobile(this.f.phone);
    if (!no) return this.formError.set(t.badOrder);
    if (!phone) return this.formError.set(t.badPhone);
    this.send(this.api.track(no, phone), o => {
      this.f.orderNo = '';
      this.showOrder(o);
    }, t.noOrder);
  }

  bulk() {
    const t = this.tx();
    const phone = AssistantComponent.mobile(this.f.phone);
    const name = this.f.name.trim(), message = this.f.need.trim();
    if (!name || !message) return this.formError.set(t.fill);
    if (!phone) return this.formError.set(t.badPhone);
    this.send(this.api.enquiry({ name, phone, kind: 'Bulk / wholesale order', message }), () => {
      this.f.need = '';
      this.closeForm();
      this.say({ say: this.tx().sent, lang: this.i18n.lang() });
    }, t.noServer);
  }

  private showLatest() {
    this.account.orders().subscribe({ next: l => { if (l[0]) this.showOrder(l[0], this.tx().yourLast + ' '); }, error: () => { /* the form is there */ } });
  }

  private showOrder(o: Order, before = '') {
    const t = this.tx();
    this.closeForm();
    const unpaid = o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED';
    this.say({ say: before + t.status(o.orderNo, this.i18n.status(o.status)) + (unpaid ? ' ' + t.unpaid : ''), lang: this.i18n.lang(), order: o });
  }

  private closeForm() { this.msgs.update(l => l.map(m => m.form ? { ...m, form: undefined } : m)); }

  private send<T>(call: import('rxjs').Observable<T>, done: (v: T) => void, notFound: string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.formError.set(null);
    call.subscribe({
      next: v => { this.busy.set(false); done(v); },
      error: e => {
        this.busy.set(false);
        this.formError.set(e instanceof HttpErrorResponse && e.status === 404 ? notFound : this.tx().noServer);
      },
    });
  }
}
