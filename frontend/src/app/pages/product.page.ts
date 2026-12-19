import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { IconComponent } from '../components/icon.component';
import { ProductReviewsComponent } from '../components/product-reviews.component';
import { Component, computed, inject, input, signal, effect } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { Product, Variant, waLink } from '../core/models';
import { InrPipe } from '../core/inr.pipe';
import { ProductCardComponent } from '../components/product-card.component';
import { I18nService } from '../core/i18n.service';
import { RevealDirective } from '../core/reveal.directive';

const EN = {
  home: 'Home', oils: 'Oils', mrp: 'MRP', save: 'Save', perLitre: 'per litre · inclusive of all taxes',
  chooseSize: 'Choose size', can: 'can', soldOut: 'Sold out', decrease: 'Decrease quantity', increase: 'Increase quantity',
  addToCart: 'Add to cart', buyNow: 'Buy now', orderWa: 'Order this on WhatsApp',
  freeDelivery: 'Free delivery', above: 'above ₹2,500', securePay: 'Secure payment', payModes: 'UPI, cards, net banking',
  freshBatch: 'Fresh batch', woodPressed: 'wood pressed, no chemicals',
  about: 'About this oil', bestFor: 'Best for:', alsoLike: 'You may also like',
  waMsg: (qty: number, name: string, size: string) => `Hello, I would like to order ${qty} x ${name} ${size}.`,
  pageTitle: 'Swavalambi Siddaganga Oil Mill',
  rating: '4.9 · 169+ Google reviews', seal: 'WOOD PRESSED · NO CHEMICALS · TUMAKURU · ', off: '% OFF',
  loveEyebrow: 'Why families love it', loveTitle: 'Pressed slowly. Tastes like home.', perfectFor: 'Perfect for',
  madeEyebrow: 'From seed to can', madeTitle: 'How every can is made',
  steps: ['Seed selection', 'Slow grinding', 'Natural filtering', 'Fresh collection'],
  stepsD: ['Cleaned, sun-rested and sorted by hand.', 'Wooden press at low heat keeps aroma alive.', 'Settles naturally. No chemicals, no bleach.', 'Packed fresh, shipped within 24 hours.'],
};
const KN: typeof EN = {
  home: 'ಮುಖಪುಟ', oils: 'ಎಣ್ಣೆಗಳು', mrp: 'MRP', save: 'ಉಳಿತಾಯ', perLitre: 'ಪ್ರತಿ ಲೀಟರ್‌ಗೆ · ಎಲ್ಲ ತೆರಿಗೆ ಸೇರಿ',
  chooseSize: 'ಗಾತ್ರ ಆಯ್ಕೆಮಾಡಿ', can: 'ಕ್ಯಾನ್', soldOut: 'ಸ್ಟಾಕ್ ಇಲ್ಲ', decrease: 'ಪ್ರಮಾಣ ಕಡಿಮೆ ಮಾಡಿ', increase: 'ಪ್ರಮಾಣ ಹೆಚ್ಚಿಸಿ',
  addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ', buyNow: 'ಈಗಲೇ ಖರೀದಿಸಿ', orderWa: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ',
  freeDelivery: 'ಉಚಿತ ಡೆಲಿವರಿ', above: '₹2,500 ಮೇಲ್ಪಟ್ಟ ಆರ್ಡರ್‌ಗೆ', securePay: 'ಸುರಕ್ಷಿತ ಪಾವತಿ', payModes: 'UPI, ಕಾರ್ಡ್, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್',
  freshBatch: 'ಹೊಸ ಬ್ಯಾಚ್', woodPressed: 'ಮರದ ಗಾಣದ ಎಣ್ಣೆ, ರಾಸಾಯನಿಕವಿಲ್ಲ',
  about: 'ಈ ಎಣ್ಣೆಯ ಬಗ್ಗೆ', bestFor: 'ಯಾವುದಕ್ಕೆ ಸೂಕ್ತ:', alsoLike: 'ನಿಮಗೆ ಇವೂ ಇಷ್ಟವಾಗಬಹುದು',
  waMsg: (qty: number, name: string, size: string) => `ನಮಸ್ಕಾರ, ನನಗೆ ${name} ${size} × ${qty} ಆರ್ಡರ್ ಮಾಡಬೇಕು.`,
  pageTitle: 'ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ',
  rating: '4.9 · 169+ Google ವಿಮರ್ಶೆಗಳು', seal: 'ಮರದ ಗಾಣ · ರಾಸಾಯನಿಕ ರಹಿತ · ತುಮಕೂರು · ', off: '% ರಿಯಾಯಿತಿ',
  loveEyebrow: 'ಕುಟುಂಬಗಳು ಇಷ್ಟಪಡುವ ಕಾರಣ', loveTitle: 'ನಿಧಾನವಾಗಿ ತೆಗೆದದ್ದು. ಮನೆಯ ರುಚಿ.', perfectFor: 'ಇದಕ್ಕೆ ಸೂಕ್ತ',
  madeEyebrow: 'ಬೀಜದಿಂದ ಕ್ಯಾನ್‌ವರೆಗೆ', madeTitle: 'ಪ್ರತಿ ಕ್ಯಾನ್ ಹೇಗೆ ತಯಾರಾಗುತ್ತದೆ',
  steps: ['ಬೀಜ ಆಯ್ಕೆ', 'ನಿಧಾನವಾಗಿ ಅರೆಯುವುದು', 'ಸಹಜವಾಗಿ ಸೋಸುವುದು', 'ತಾಜಾ ಸಂಗ್ರಹ'],
  stepsD: ['ಸ್ವಚ್ಛಗೊಳಿಸಿ, ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಿ, ಕೈಯಿಂದ ಆರಿಸಲಾಗುತ್ತದೆ.', 'ಕಡಿಮೆ ಉಷ್ಣತೆಯ ಮರದ ಗಾಣ ಸುವಾಸನೆ ಉಳಿಸುತ್ತದೆ.', 'ಸಹಜವಾಗಿ ತಿಳಿಯಾಗುತ್ತದೆ. ರಾಸಾಯನಿಕವಿಲ್ಲ.', 'ತಾಜಾ ಪ್ಯಾಕ್, 24 ಗಂಟೆಯೊಳಗೆ ರವಾನೆ.'],
};

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, IconComponent, RouterLink, InrPipe, ProductCardComponent, ProductReviewsComponent, RevealDirective],
  template: `
    @let t = tx();
    <section class="pd-hero" [style.--accent]="product()?.accent || '#d9a441'">
      <div class="glow"></div><div class="glow g2"></div>
      <div class="wrap">
        <nav class="crumbs"><a routerLink="/">{{ t.home }}</a><span>/</span><a routerLink="/" fragment="oils">{{ t.oils }}</a><span>/</span><b>{{ product() ? i18n.product(product()!).name : '' }}</b></nav>

        @if (error()) { <div class="alert alert-err">{{ error() }}</div> }

        @if (product(); as p) {
          @let v = variant()!;
          @let pp = i18n.product(p);
          <div class="pd">
            <div class="gallery reveal">
              <div class="stage">
                <div class="halo"></div>
                <div class="rays"></div>
                <div class="arch main-img"><img [src]="(v.imageUrl || p.imageUrl) | cdn: 640 : (p | oilArt: v.size)" [alt]="pp.name + ' ' + v.size"></div>
                @if (off(v) > 0) { <span class="off-badge"><b>{{ off(v) }}%</b><small>{{ t.off.replace('%', '').trim() }}</small></span> }
                <svg class="seal" viewBox="0 0 120 120" aria-hidden="true">
                  <defs><path id="pdSeal" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
                  <circle cx="60" cy="60" r="58" />
                  <text><textPath href="#pdSeal" textLength="286" lengthAdjust="spacing">{{ t.seal }}</textPath></text>
                </svg>
                <span class="seal-core" aria-hidden="true"><app-icon name="drop" [size]="24" [stroke]="1.8" /></span>
              </div>
              <div class="thumbs">
                @for (s of p.variants; track s.id) {
                  <button [class.on]="s.id === v.id" (click)="picked.set(s.id)" [attr.aria-label]="s.size">
                    <img [src]="(s.imageUrl || p.imageUrl) | cdn: 90 : (p | oilArt: s.size)" alt=""><span>{{ s.size }}</span>
                  </button>
                }
              </div>
            </div>

            <div class="info reveal">
              @if (pp.badge) { <span class="ribbon"><app-icon name="badge" [size]="14" /> {{ pp.badge }}</span> }
              <h1>{{ pp.name }}</h1>
              @if (pp.altName) { <p class="knn" [class.kn]="!i18n.isKn()">{{ pp.altName }}</p> }
              <p class="tag">{{ pp.tagline }}</p>
              <p class="rating"><span class="stars">★★★★★</span> {{ t.rating }}</p>

              <div class="buy-card">
                <div class="price-box">
                  <span class="price">{{ v.price | inr }}</span>
                  @if (v.mrp > v.price) {
                    <span class="mrp">{{ t.mrp }} {{ v.mrp | inr }}</span>
                    <span class="off">{{ t.save }} {{ v.mrp - v.price | inr }}</span>
                  }
                  <small>{{ perLitre(v) | inr }} {{ t.perLitre }}</small>
                </div>

                <h4>{{ t.chooseSize }}</h4>
                <div class="sizes">
                  @for (s of p.variants; track s.id) {
                    <button [class.on]="s.id === v.id" [disabled]="!s.inStock" (click)="picked.set(s.id)">
                      <span class="can-ic"><app-icon name="jar" [size]="20" /></span>
                      <span><b>{{ s.size }} {{ t.can }}</b><small>{{ s.inStock ? (s.price | inr) : t.soldOut }}</small></span>
                    </button>
                  }
                </div>

                <div class="buy">
                  <div class="stepper big">
                    <button (click)="qty.set(qty() > 1 ? qty() - 1 : 1)" [attr.aria-label]="t.decrease">−</button>
                    <span>{{ qty() }}</span>
                    <button (click)="qty.set(qty() < 50 ? qty() + 1 : 50)" [attr.aria-label]="t.increase">+</button>
                  </div>
                  <button class="btn btn-ghost btn-lg" [disabled]="!v.inStock" (click)="add(p, v)">{{ t.addToCart }}</button>
                  <button class="btn btn-primary btn-lg grow" [disabled]="!v.inStock" (click)="buy(p, v)">{{ t.buyNow }} · {{ v.price * qty() | inr }}</button>
                </div>
                <a class="btn btn-wa btn-block" [href]="wa(t.waMsg(qty(), pp.name, v.size))" target="_blank" rel="noopener">{{ t.orderWa }}</a>

                <ul class="perks">
                  <li><app-icon name="truck" [size]="20" /><span><b>{{ t.freeDelivery }}</b>{{ t.above }}</span></li>
                  <li><app-icon name="shield" [size]="20" /><span><b>{{ t.securePay }}</b>{{ t.payModes }}</span></li>
                  <li><app-icon name="leaf" [size]="20" /><span><b>{{ t.freshBatch }}</b>{{ t.woodPressed }}</span></li>
                </ul>
              </div>
            </div>
          </div>
        } @else if (!error()) {
          <div class="pd"><div class="skeleton dark" style="height: 460px"></div><div class="skeleton dark" style="height: 460px"></div></div>
        }
      </div>
    </section>

    @if (product(); as p) {
      @let pp = i18n.product(p);
      <div class="wrap below">
        <!-- Why families love it -->
        <section class="love">
          <div class="love-copy" reveal>
            <span class="eyebrow">{{ t.loveEyebrow }}</span>
            <h2 class="section-title">{{ t.loveTitle }}</h2>
            <p>{{ pp.description }}</p>
            @if (pp.bestFor) {
              <h4>{{ t.perfectFor }}</h4>
              <div class="uses">@for (u of uses(pp.bestFor); track $index) { <span>{{ u }}</span> }</div>
            }
          </div>
          @if (pp.benefits.length) {
            <div class="benefits">
              @for (b of pp.benefits; track $index; let i = $index) {
                <div class="ben" [reveal]="i * 90">
                  <span class="ic"><app-icon [name]="benefitIcons[i % benefitIcons.length]" [size]="24" /></span>
                  <b>{{ b }}</b>
                </div>
              }
            </div>
          }
        </section>

        <!-- How every can is made -->
        <section class="made">
          <div class="center" reveal>
            <span class="eyebrow">{{ t.madeEyebrow }}</span>
            <h2 class="section-title">{{ t.madeTitle }}</h2>
            <div class="ornament"><i></i></div>
          </div>
          <div class="steps">
            @for (st of t.steps; track $index; let i = $index) {
              <figure [reveal]="i * 110">
                <div class="ph"><img [src]="stepImgs[i]" [alt]="st" loading="lazy"><span class="n">0{{ i + 1 }}</span></div>
                <figcaption><b>{{ st }}</b><small>{{ t.stepsD[i] }}</small></figcaption>
              </figure>
            }
          </div>
        </section>

        <app-product-reviews [slug]="p.slug" />

        @if (others().length) {
          <section class="more">
            <div class="more-head" reveal>
              <h2 class="section-title">{{ t.alsoLike }}</h2>
              <div class="ornament left"><i></i></div>
            </div>
            <div class="grid">
              @for (o of others(); track o.id; let i = $index) { <app-product-card [product]="o" [rating]="ratings()[o.id]" [reveal]="i * 90" /> }
            </div>
          </section>
        }
      </div>
    }
  `,
  styles: [`
    /* ---------- dark stage at the top ---------- */
    .pd-hero { position: relative; overflow: hidden; color: #fff; padding: 22px 0 64px;
      background: radial-gradient(60% 80% at 22% 30%, color-mix(in srgb, var(--accent) 30%, transparent) 0%, transparent 60%),
                  radial-gradient(120% 140% at 15% 0%, #2d5a3e 0%, var(--green-800) 45%, var(--green-900) 100%); }
    .pd-hero::after { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .45;
      background-image: radial-gradient(rgba(240,205,127,.18) 1px, transparent 1px); background-size: 22px 22px;
      mask-image: linear-gradient(80deg, #000 10%, transparent 55%); -webkit-mask-image: linear-gradient(80deg, #000 10%, transparent 55%); }
    .glow { position: absolute; width: 520px; height: 520px; left: -140px; top: -160px; background: radial-gradient(circle, rgba(240,205,127,.28), transparent 60%); filter: blur(10px); animation: breathe 7s ease-in-out infinite; }
    .glow.g2 { width: 420px; height: 420px; left: auto; right: -160px; top: auto; bottom: -200px; background: radial-gradient(circle, rgba(76,140,98,.45), transparent 65%); animation-delay: -3s; }
    @keyframes breathe { 50% { transform: scale(1.12); opacity: .75; } }
    .pd-hero .wrap { position: relative; z-index: 2; }
    .crumbs { display: flex; flex-wrap: wrap; gap: 8px; font-size: 13.5px; color: rgba(255,255,255,.6); margin-bottom: 20px; }
    .crumbs a:hover { color: var(--gold-300); }
    .crumbs b { color: var(--gold-300); font-weight: 600; }
    .pd { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 56px; align-items: start; }

    .gallery { position: sticky; top: 96px; }
    .stage { position: relative; height: 540px; display: grid; place-items: center; }
    .halo { position: absolute; left: 50%; top: 50%; width: 480px; height: 480px; transform: translate(-50%, -50%); border-radius: 50%;
      background: radial-gradient(circle, rgba(247,220,150,.5) 0%, color-mix(in srgb, var(--accent) 22%, transparent) 40%, transparent 68%); animation: breathe 6s ease-in-out infinite; }
    .rays { position: absolute; left: 50%; top: 50%; width: 640px; height: 640px; transform: translate(-50%, -50%); border-radius: 50%; opacity: .35;
      background: repeating-conic-gradient(rgba(240,205,127,.35) 0deg 2deg, transparent 2deg 15deg);
      mask-image: radial-gradient(circle, #000 20%, transparent 62%); -webkit-mask-image: radial-gradient(circle, #000 20%, transparent 62%); animation: spin 90s linear infinite; }
    .arch { position: relative; z-index: 2; width: 340px; height: 500px; overflow: hidden; border-radius: 999px 999px 30px 30px; background: #fbf7ef; cursor: zoom-in;
      border: 5px solid #fff8e8; box-shadow: 0 0 0 1px rgba(240,205,127,.6), 0 50px 70px -30px rgba(0,0,0,.8), 0 0 80px -10px rgba(240,205,127,.4); }
    .arch::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 2px rgba(231,181,78,.45); pointer-events: none; }
    .arch img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 40%; transition: transform .7s cubic-bezier(.2,.7,.2,1); animation: fadeIn .5s ease; }
    .arch:hover img { transform: scale(1.08); }
    @keyframes fadeIn { from { opacity: 0; transform: scale(1.03); } }
    .off-badge { position: absolute; z-index: 4; left: calc(50% - 215px); bottom: 70px; width: 86px; height: 86px; border-radius: 50%; display: grid; place-content: center; text-align: center;
      background: linear-gradient(160deg, var(--gold-300), var(--gold-500)); color: var(--green-900); box-shadow: 0 16px 30px -12px rgba(0,0,0,.6), inset 0 0 0 3px rgba(255,255,255,.35); animation: bob 5s ease-in-out infinite; }
    .off-badge b { font: 800 24px/1 var(--serif); }
    .off-badge small { font-size: 11px; font-weight: 800; letter-spacing: .08em; }
    @keyframes bob { 50% { transform: translateY(-8px); } }
    .seal { position: absolute; z-index: 4; right: calc(50% - 230px); top: 20px; width: 110px; height: 110px; animation: spin 18s linear infinite; }
    .seal circle { fill: var(--gold-500); stroke: #f7dc96; stroke-width: 1.5; }
    .seal text { font: 800 8.4px var(--sans); fill: var(--green-900); }
    .seal-core { position: absolute; z-index: 5; right: calc(50% - 230px); top: 20px; width: 110px; height: 110px; display: grid; place-items: center; color: var(--green-900); pointer-events: none; }
    .seal-core::before { content: ''; position: absolute; width: 54px; height: 54px; border-radius: 50%; background: #f7dc96; box-shadow: inset 0 0 0 2px var(--gold-600); }
    .seal-core app-icon { position: relative; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .thumbs { display: flex; justify-content: center; gap: 12px; margin-top: 6px; }
    .thumbs button { position: relative; width: 72px; height: 96px; padding: 0; border: 3px solid rgba(255,255,255,.25); border-radius: 999px 999px 14px 14px; overflow: hidden; cursor: pointer; background: #fbf7ef; transition: border-color .2s, transform .2s; }
    .thumbs button:hover { transform: translateY(-3px); }
    .thumbs button.on { border-color: var(--gold-300); box-shadow: 0 0 0 3px rgba(240,205,127,.25); }
    .thumbs img { width: 100%; height: 100%; object-fit: cover; }
    .thumbs span { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(transparent, rgba(0,0,0,.75)); color: #fff; font-size: 12px; font-weight: 700; padding: 10px 0 4px; }

    .info { padding-top: 10px; }
    .ribbon { display: inline-flex; align-items: center; gap: 6px; background: rgba(240,205,127,.14); color: var(--gold-300); border: 1px solid rgba(240,205,127,.45); font-size: 12.5px; font-weight: 700; padding: 6px 12px; border-radius: 999px; margin-bottom: 14px; letter-spacing: .03em; }
    h1 { font-size: clamp(34px, 4.4vw, 56px); color: #fff; letter-spacing: -.02em; line-height: 1.05; }
    .knn { color: var(--gold-300); font-size: 22px; margin-top: 6px; }
    .tag { font: italic 500 20px/1.4 var(--serif); color: rgba(255,255,255,.88); margin-top: 12px; }
    .rating { display: flex; align-items: center; gap: 8px; font-size: 14px; color: rgba(255,255,255,.75); margin: 12px 0 22px; }
    .stars { color: var(--gold-300); letter-spacing: 2px; }

    .buy-card { background: #fff; color: var(--ink); border-radius: 26px; padding: 22px; box-shadow: 0 40px 70px -40px rgba(0,0,0,.8), 0 0 0 1px rgba(240,205,127,.35); }
    .price-box { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin-bottom: 18px; padding-bottom: 16px; border-bottom: 1px dashed var(--line); }
    .price-box .price { font: 700 40px/1 var(--serif); color: var(--green-900); letter-spacing: -.02em; }
    .price-box small { flex-basis: 100%; color: var(--muted); }
    .off { font-size: 13px; font-weight: 800; color: #fff; background: var(--ok); padding: 3px 10px; border-radius: 999px; }
    h4 { font-family: var(--sans); font-size: 12.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin: 0 0 10px; }
    .sizes { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 18px; }
    .sizes button { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1.5px solid var(--line); border-radius: 16px; background: var(--cream); cursor: pointer; text-align: left; transition: all .2s; color: var(--ink); }
    .sizes button:hover:not(:disabled) { border-color: var(--gold-300); }
    .sizes button span:last-child { display: grid; gap: 1px; }
    .sizes button small { color: var(--muted); font-size: 14px; }
    .can-ic { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: #fff; color: var(--gold-600); flex: none; border: 1px solid var(--line); }
    .sizes button.on { border-color: var(--green-700); background: var(--green-100); box-shadow: inset 0 0 0 1px var(--green-700); }
    .sizes button.on .can-ic { background: var(--green-700); color: var(--gold-300); border-color: var(--green-700); }
    .sizes button:disabled { opacity: .5; cursor: not-allowed; }
    .buy { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
    .stepper.big { height: 54px; }
    .stepper.big button { width: 46px; }
    .grow { flex: 1; }
    .perks { list-style: none; padding: 0; margin: 16px 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .perks li { display: flex; gap: 9px; align-items: center; background: var(--cream); border-radius: 14px; padding: 10px; font-size: 12px; color: var(--muted); line-height: 1.3; }
    .perks app-icon { color: var(--gold-600); flex: none; }
    .perks b { display: block; color: var(--green-800); font-size: 13px; }
    .skeleton.dark { background: rgba(255,255,255,.08); }

    /* ---------- below the stage ---------- */
    .below { padding-bottom: 40px; }
    .love { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 50px; align-items: center; padding: 80px 0 30px; }
    .love-copy p { color: #4a463d; font-size: 16.5px; margin: 14px 0 22px; }
    .uses { display: flex; flex-wrap: wrap; gap: 8px; }
    .uses span { padding: 8px 14px; border-radius: 999px; background: #fff; border: 1px solid var(--line); font-weight: 600; font-size: 14px; color: var(--green-800); box-shadow: 0 6px 14px -10px rgba(31,61,43,.4); }
    .uses span::before { content: '✦'; color: var(--gold-500); margin-right: 7px; font-size: 11px; }
    .benefits { display: grid; gap: 14px; }
    .ben { display: flex; align-items: center; gap: 16px; padding: 18px 20px; background: #fff; border: 1px solid var(--line); border-radius: 20px; box-shadow: 0 18px 34px -28px rgba(31,61,43,.55); transition: transform .25s; }
    .ben:hover { transform: translateX(6px); }
    .ben .ic { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; flex: none; color: var(--gold-300);
      background: linear-gradient(150deg, var(--green-600), var(--green-900)); box-shadow: inset 0 0 0 1px rgba(240,205,127,.35); }
    .ben b { font-size: 17px; color: var(--green-800); }
    .made { padding: 60px 0 20px; }
    .steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-top: 30px; }
    .steps figure { margin: 0; }
    .ph { position: relative; aspect-ratio: 4 / 3; border-radius: 22px; overflow: hidden; box-shadow: 0 22px 40px -30px rgba(31,61,43,.7); }
    .ph img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s; }
    .steps figure:hover .ph img { transform: scale(1.07); }
    .ph .n { position: absolute; left: 12px; top: 12px; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font: 700 15px var(--serif); background: var(--gold-500); color: var(--green-900); box-shadow: 0 6px 14px -6px rgba(0,0,0,.5); }
    figcaption { padding: 14px 4px 0; display: grid; gap: 4px; }
    figcaption b { font: 700 18px var(--serif); color: var(--green-800); }
    figcaption small { color: var(--muted); font-size: 14px; }
    .more { margin-top: 70px; }
    .more-head { margin-bottom: 22px; }
    .center { text-align: center; }
    .ornament.left { justify-content: flex-start; margin-left: 0; }
    .ornament.left::before { display: none; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; }

    @media (max-width: 1000px) {
      .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .love { grid-template-columns: minmax(0, 1fr); gap: 30px; padding-top: 56px; }
    }
    @media (max-width: 900px) {
      .pd-hero { padding: 16px 0 40px; }
      .gallery { position: static; }
      .pd { grid-template-columns: minmax(0, 1fr); gap: 18px; }
      .gallery { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px; }
      .stage { height: 300px; }
      .arch { width: 190px; height: 280px; border-width: 4px; }
      .halo { width: 290px; height: 290px; } .rays { width: 380px; height: 380px; }
      .seal, .seal-core { width: 70px; height: 70px; right: calc(50% - 132px); top: 0; }
      .seal-core::before { width: 36px; height: 36px; }
      .off-badge { width: 60px; height: 60px; left: calc(50% - 125px); bottom: 26px; }
      .off-badge b { font-size: 17px; } .off-badge small { font-size: 9px; }
      .thumbs { flex-direction: column; margin: 0; gap: 8px; }
      .thumbs button { width: 54px; height: 72px; }
      .thumbs span { font-size: 11px; }
      h1 { font-size: 32px; }
      .tag { font-size: 17px; margin-top: 6px; }
      .rating { margin: 8px 0 16px; }
      .ribbon { margin-bottom: 8px; }
      .info { text-align: center; padding-top: 0; }
      .rating { justify-content: center; }
      .buy-card { text-align: left; padding: 18px; }
      .perks { grid-template-columns: minmax(0, 1fr); }
      /* "You may also like": one row of two on phones and tablets. */
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .grid > :nth-child(n+3) { display: none; }
      .buy .btn-ghost { flex: 1; }
      .buy .grow { flex-basis: 100%; }
    }
    @media (max-width: 400px) {
      .seal, .seal-core { right: 0; }
      .off-badge { left: 0; }
      .steps { grid-template-columns: minmax(0, 1fr); }
      .price-box .price { font-size: 34px; }
    }
  `],
})
export class ProductPage {
  slug = input.required<string>();
  private api = inject(ApiService);
  ratings = this.api.ratings;
  private cart = inject(CartService);
  private router = inject(Router);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  wa = waLink;

  product = signal<Product | null>(null);
  error = signal<string | null>(null);
  picked = signal<number | null>(null);
  qty = signal(1);

  variant = computed<Variant | null>(() => {
    const p = this.product();
    if (!p) return null;
    return p.variants.find(v => v.id === this.picked()) ?? p.variants.find(v => v.inStock) ?? p.variants[0];
  });
  others = computed(() => this.api.products().filter(p => p.slug !== this.slug()).slice(0, 3));

  constructor() {
    effect(onCleanup => {
      const slug = this.slug();
      this.product.set(null);
      this.error.set(null);
      this.picked.set(null);
      this.qty.set(1);
      const load = this.api.product(slug).subscribe({
        next: p => { this.product.set(p); document.title = `${this.i18n.product(p).name} | ${this.tx().pageTitle}`; },
        error: e => this.error.set(errorMessage(e)),
      });
      onCleanup(() => load.unsubscribe()); // a slow answer for the previous oil must not replace this one
    }, { allowSignalWrites: true });
    this.api.loadRatings();
    this.api.loadProducts().subscribe({ error: () => {} });
  }

  readonly benefitIcons = ['heart', 'flame', 'leaf', 'badge', 'drop'];
  readonly stepImgs = ['/img/01-seed-selection.webp', '/img/02-slow-grinding.webp', '/img/03-natural-filtering.webp', '/img/04-oil-collection.webp'];
  off(v: Variant) { return v.mrp > v.price ? Math.round((1 - v.price / v.mrp) * 100) : 0; }
  uses(bestFor: string) { return bestFor.split(/\s*,\s*/).filter(Boolean); }
  perLitre(v: Variant) { return Math.round(v.price / (v.litres || 1)); }
  add(p: Product, v: Variant) { this.cart.add(p, v, this.qty(), true); }
  buy(p: Product, v: Variant) {
    // At least the quantity shown on the button; tapping twice does not add it twice.
    const missing = this.qty() - this.cart.qtyOf(v.id);
    if (missing > 0) this.cart.add(p, v, missing);
    this.router.navigate(['/checkout']);
  }
}
