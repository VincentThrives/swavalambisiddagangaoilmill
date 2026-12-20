import { Component, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AccountService } from '../core/account.service';
import { ApiService } from '../core/api.service';
import { BackService } from '../core/back.service';
import { I18nService } from '../core/i18n.service';
import { ProductReviews } from '../core/models';
import { StarsComponent } from './stars.component';

const EN = {
  eyebrow: 'Customer reviews', title: 'What buyers say', outOf: 'out of 5',
  count: (n: number) => n === 1 ? '1 review' : `${n} reviews`,
  verified: 'Verified buyer', fromMill: 'From the mill', more: 'Show more reviews', photo: 'Customer photo', close: 'Close photo',
  onlyBuyers: 'Every review is from someone who bought this oil here.',
  none: 'No reviews yet', noneSub: 'Bought this oil from us? Be the first to share how it was.',
  write: 'Write a review', writeSub: 'Open your delivered order and tap "Rate this oil".',
};
const KN: typeof EN = {
  eyebrow: 'ಗ್ರಾಹಕರ ವಿಮರ್ಶೆಗಳು', title: 'ಖರೀದಿಸಿದವರು ಏನು ಹೇಳುತ್ತಾರೆ', outOf: '5 ರಲ್ಲಿ',
  count: n => `${n} ${n === 1 ? 'ವಿಮರ್ಶೆ' : 'ವಿಮರ್ಶೆಗಳು'}`,
  verified: 'ದೃಢೀಕೃತ ಖರೀದಿದಾರ', fromMill: 'ಗಾಣದಿಂದ ಉತ್ತರ', more: 'ಇನ್ನಷ್ಟು ವಿಮರ್ಶೆ ತೋರಿಸಿ', photo: 'ಗ್ರಾಹಕರ ಫೋಟೋ', close: 'ಫೋಟೋ ಮುಚ್ಚಿ',
  onlyBuyers: 'ಪ್ರತಿ ವಿಮರ್ಶೆಯೂ ಈ ಎಣ್ಣೆಯನ್ನು ನಮ್ಮಲ್ಲಿ ಖರೀದಿಸಿದವರದ್ದು.',
  none: 'ಇನ್ನೂ ವಿಮರ್ಶೆಗಳಿಲ್ಲ', noneSub: 'ಈ ಎಣ್ಣೆಯನ್ನು ನಮ್ಮಿಂದ ಖರೀದಿಸಿದ್ದೀರಾ? ಮೊದಲ ಅನುಭವ ಹಂಚಿಕೊಳ್ಳಿ.',
  write: 'ವಿಮರ್ಶೆ ಬರೆಯಿರಿ', writeSub: 'ತಲುಪಿದ ಆರ್ಡರ್ ತೆರೆದು "ರೇಟಿಂಗ್ ನೀಡಿ" ಒತ್ತಿ.',
};

const STEP = 6;

/** Approved reviews of one oil, on its page. */
@Component({
  selector: 'app-product-reviews',
  standalone: true,
  imports: [DatePipe, RouterLink, StarsComponent],
  template: `
    @let t = tx();
    @if (data(); as d) {
      <section class="reviews" id="reviews">
        <div class="panel">
          <aside>
            <span class="eyebrow">{{ t.eyebrow }}</span>
            <h2>{{ t.title }}</h2>
            @if (d.count) {
              <div class="score"><b>{{ d.average.toFixed(1) }}</b><div><app-stars [value]="d.average" [size]="22" /><small>{{ t.outOf }} · {{ t.count(d.count) }}</small></div></div>
              <ul class="bars">
                @for (n of [5, 4, 3, 2, 1]; track n) {
                  <li><span>{{ n }} ★</span><i><em [style.width.%]="d.stars[n - 1] / d.count * 100"></em></i><span>{{ d.stars[n - 1] }}</span></li>
                }
              </ul>
              <p class="only">✓ {{ t.onlyBuyers }}</p>
            } @else {
              <div class="score empty"><app-stars [value]="0" [size]="28" /><div><strong>{{ t.none }}</strong><small>{{ t.noneSub }}</small></div></div>
            }
            <a class="btn btn-gold" [routerLink]="account.loggedIn() ? '/account' : '/track'">{{ t.write }}</a>
            <small class="hint">{{ t.writeSub }}</small>
          </aside>

          @if (d.count) {
            <div class="list">
              @for (r of d.reviews.slice(0, shown()); track r.id) {
                <article>
                  <header>
                    <span class="av" aria-hidden="true">{{ initial(r.name) }}</span>
                    <div class="who"><b>{{ r.name }}</b><small>@if (r.city) { {{ r.city }} · }{{ r.createdAt | date: 'd MMM y' : undefined : i18n.locale() }}</small></div>
                    <span class="ver">✓ {{ t.verified }}</span>
                  </header>
                  <div class="rate"><app-stars [value]="r.rating" [size]="17" />@if (r.size) { <small>{{ r.size }}</small> }</div>
                  @if (r.comment) { <p class="say">{{ r.comment }}</p> }
                  @if (r.photos.length) {
                    <div class="pics">
                      @for (p of r.photos; track p) { <button type="button" (click)="show(p)" [attr.aria-label]="t.photo"><img [src]="api.reviewPhotoUrl(p)" alt="" loading="lazy"></button> }
                    </div>
                  }
                  @if (r.reply) { <div class="reply"><b>{{ t.fromMill }}</b><p>{{ r.reply }}</p></div> }
                </article>
              }
              @if (d.reviews.length > shown()) { <button type="button" class="btn btn-ghost more" (click)="shown.set(shown() + step)">{{ t.more }}</button> }
            </div>
          }
        </div>
      </section>
      <dialog #box (click)="box.close()" (close)="big.set(null)" [attr.aria-label]="t.photo">
        @if (big(); as p) { <img [src]="api.reviewPhotoUrl(p)" [alt]="t.photo"> }
        <button type="button" [attr.aria-label]="t.close">✕</button>
      </dialog>
    }
  `,
  styles: [`
    .reviews { margin-top: 76px; scroll-margin-top: 90px; }
    .panel { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 26px; align-items: start; }
    .panel:not(:has(.list)) { grid-template-columns: minmax(0, 560px); justify-content: center; text-align: center; }
    aside { position: sticky; top: 92px; border-radius: 26px; padding: 28px 26px; color: #fff; display: grid; gap: 14px;
      background: radial-gradient(90% 70% at 100% 0%, rgba(217,164,65,.36), transparent 62%), linear-gradient(160deg, var(--green-700), var(--green-900)); box-shadow: var(--shadow-lg); }
    .panel:not(:has(.list)) aside { position: static; justify-items: center; }
    aside .eyebrow { color: var(--gold-300); }
    aside h2 { font-size: 28px; }
    .score { display: flex; align-items: center; gap: 16px; }
    .score > b { font: 700 58px/1 var(--serif); color: var(--gold-300); }
    .score > div { display: grid; gap: 5px; }
    .score small, .hint { color: #cfdcd3; font-size: 13.5px; }
    .score.empty { flex-direction: column; gap: 10px; }
    .score strong { font: 700 20px var(--serif); }
    .bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .bars li { display: grid; grid-template-columns: 34px 1fr 26px; gap: 10px; align-items: center; font-size: 13px; }
    .bars li span:last-child { text-align: right; }
    .bars i { height: 8px; border-radius: 8px; background: rgba(255,255,255,.16); overflow: hidden; }
    .bars em { display: block; height: 100%; border-radius: 8px; background: linear-gradient(90deg, var(--gold-500), var(--gold-300)); }
    .only { font-size: 13px; color: #dfe9e2; border-top: 1px solid rgba(255,255,255,.16); padding-top: 14px; }
    .hint { margin-top: -6px; }
    .list { display: grid; gap: 16px; }
    article { background: #fff; border: 1px solid var(--line); border-radius: 22px; padding: 20px 22px; display: grid; gap: 12px; box-shadow: var(--shadow-sm); }
    article header { display: flex; align-items: center; gap: 12px; }
    .av { flex: none; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font: 700 19px var(--serif); color: var(--green-900); background: linear-gradient(180deg, var(--gold-300), var(--gold-500)); }
    .who { flex: 1; min-width: 0; display: grid; }
    .who b { overflow-wrap: anywhere; }
    .who small, .rate small { color: var(--muted); font-size: 13px; }
    .ver { font-size: 12px; font-weight: 700; color: var(--ok); background: var(--green-100); padding: 4px 10px; border-radius: 999px; }
    .rate { display: flex; align-items: center; gap: 10px; }
    .say { font-size: 15.5px; line-height: 1.65; white-space: pre-line; overflow-wrap: anywhere; }
    .pics { display: flex; gap: 10px; flex-wrap: wrap; }
    .pics button { padding: 0; border: 0; background: var(--sand); width: 104px; height: 104px; border-radius: 14px; overflow: hidden; cursor: zoom-in; }
    .pics img { width: 100%; height: 100%; object-fit: cover; transition: transform .3s; }
    .pics button:hover img { transform: scale(1.06); }
    .reply { background: var(--cream); border-left: 3px solid var(--gold-500); border-radius: 4px 14px 14px 4px; padding: 11px 15px; font-size: 14.5px; white-space: pre-line; overflow-wrap: anywhere; }
    .reply b { color: var(--green-700); font-size: 13px; }
    .more { justify-self: center; }
    dialog { border: 0; padding: 0; background: transparent; max-width: 94vw; max-height: 92vh; cursor: zoom-out; }
    dialog::backdrop { background: rgba(10, 22, 15, .86); }
    dialog img { max-width: 94vw; max-height: 88vh; border-radius: 16px; }
    dialog button { position: absolute; top: 10px; right: 10px; width: 42px; height: 42px; border-radius: 50%; border: 0; background: #fff; font-size: 16px; cursor: pointer; }
    @media (max-width: 900px) {
      .reviews { margin-top: 54px; }
      .panel, .panel:not(:has(.list)) { grid-template-columns: minmax(0, 1fr); }
      aside { position: static; padding: 24px 20px; border-radius: 22px; }
    }
    @media (max-width: 480px) {
      article { padding: 16px; }
      article header { flex-wrap: wrap; }
      .pics button { width: 88px; height: 88px; }
    }
  `],
})
export class ProductReviewsComponent {
  slug = input.required<string>();
  api = inject(ApiService);
  account = inject(AccountService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  readonly step = STEP;
  data = signal<ProductReviews | null>(null);
  shown = signal(STEP);
  big = signal<string | null>(null);
  private box = viewChild<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    inject(BackService).layer(() => !!this.big(), () => this.box()?.nativeElement.close());
    effect(onCleanup => {
      const slug = this.slug();
      this.data.set(null);
      this.shown.set(STEP);
      const load = this.api.productReviews(slug).subscribe({ next: d => this.data.set(d), error: () => { /* the page works without reviews */ } });
      onCleanup(() => load.unsubscribe());
    }, { allowSignalWrites: true });
  }

  initial(name: string) { return [...name][0]?.toUpperCase() ?? '★'; }
  show(id: string) { this.big.set(id); this.box()?.nativeElement.showModal(); }
}
