import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { Product, Variant } from '../core/models';
import { InrPipe } from '../core/inr.pipe';
import { I18nService } from '../core/i18n.service';

const EN = {
  off: '% OFF', bestFor: 'Best for:', inStock: 'In stock · ships in 24h', soldOutSoon: 'Sold out, back soon',
  chooseSize: 'Choose size', perL: '/L', soldOut: 'Sold out', quantity: 'Quantity', decrease: 'Decrease', increase: 'Increase',
  inCart: '✓ In cart', addToCart: 'Add to cart', buyNow: 'Buy now', save: 'Save',
};
const KN: typeof EN = {
  off: '% ರಿಯಾಯಿತಿ', bestFor: 'ಇದಕ್ಕೆ ಸೂಕ್ತ:', inStock: 'ಸ್ಟಾಕ್ ಇದೆ · 24 ಗಂಟೆಯಲ್ಲಿ ರವಾನೆ', soldOutSoon: 'ಸ್ಟಾಕ್ ಮುಗಿದಿದೆ, ಶೀಘ್ರದಲ್ಲೇ ಲಭ್ಯ',
  chooseSize: 'ಅಳತೆ ಆಯ್ಕೆಮಾಡಿ', perL: '/ಲೀ', soldOut: 'ಸ್ಟಾಕ್ ಇಲ್ಲ', quantity: 'ಪ್ರಮಾಣ', decrease: 'ಕಡಿಮೆ ಮಾಡಿ', increase: 'ಹೆಚ್ಚಿಸಿ',
  inCart: '✓ ಕಾರ್ಟ್‌ನಲ್ಲಿದೆ', addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ', buyNow: 'ಈಗಲೇ ಖರೀದಿಸಿ', save: 'ಉಳಿತಾಯ',
};

/**
 * The heart of the storefront: pick a size, set quantity, add or buy in one tap.
 */
@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, RouterLink, InrPipe],
  template: `
    @let p = product();
    @let v = variant();
    @let t = tx();
    @let pt = i18n.product(p);
    <article class="pc" [style.--accent]="p.accent || '#d9a441'">
      <a [routerLink]="['/oil', p.slug]" class="media" [attr.aria-label]="pt.name">
        @if (pt.badge) { <span class="ribbon">{{ pt.badge }}</span> }
        @if (offPct() > 0) { <span class="off-tag">{{ offPct() }}{{ t.off }}</span> }
        <img [src]="(v.imageUrl || p.imageUrl) | cdn: 420 : (p | oilArt: v.size)" [alt]="pt.name + ' ' + v.size" loading="lazy">
        @if (pt.tagline) { <span class="tagline">{{ pt.tagline }}</span> }
      </a>

      <div class="body">
        <div class="title">
          <a [routerLink]="['/oil', p.slug]"><h3>{{ pt.name }}</h3></a>
          @if (pt.altName) { <span class="alt" [class.kn]="!i18n.isKn()">{{ pt.altName }}</span> }
        </div>
        @if (pt.bestFor) { <p class="best">{{ t.bestFor }} {{ pt.bestFor }}</p> }
        <p class="stock" [class.out]="!v.inStock"><i></i>{{ v.inStock ? t.inStock : t.soldOutSoon }}</p>

        <div class="sizes" role="radiogroup" [attr.aria-label]="t.chooseSize">
          @for (s of p.variants; track s.id) {
            <button role="radio" [attr.aria-checked]="s.id === v.id" [class.on]="s.id === v.id"
                    [disabled]="!s.inStock" (click)="pick(s)">
              <b>{{ s.size }}</b>
              <small>{{ s.inStock ? (perLitre(s) | inr) + t.perL : t.soldOut }}</small>
            </button>
          }
        </div>

        <div class="price-row">
          <div>
            <span class="price">{{ v.price | inr }}</span>
            @if (v.mrp > v.price) { <span class="mrp">{{ v.mrp | inr }}</span><span class="save">{{ t.save }} {{ v.mrp - v.price | inr }}</span> }
          </div>
          <div class="stepper" [attr.aria-label]="t.quantity">
            <button (click)="qty.set(qty() > 1 ? qty() - 1 : 1)" [attr.aria-label]="t.decrease">−</button>
            <span>{{ qty() }}</span>
            <button (click)="qty.set(qty() < 50 ? qty() + 1 : 50)" [attr.aria-label]="t.increase">+</button>
          </div>
        </div>

        <div class="cta">
          <button class="btn btn-ghost" [disabled]="!v.inStock" (click)="add()">
            @if (inCart() > 0) { {{ t.inCart }} ({{ inCart() }}) } @else { {{ t.addToCart }} }
          </button>
          <button class="btn btn-primary" [disabled]="!v.inStock" (click)="buyNow()">{{ t.buyNow }}</button>
        </div>
      </div>
    </article>
  `,
  styles: [`
    .pc { position: relative; background: linear-gradient(180deg, #fff 60%, #fffcf5); border-radius: 26px; border: 1px solid var(--line); overflow: hidden; display: flex; flex-direction: column; height: 100%;
      box-shadow: 0 1px 0 rgba(255,255,255,.8) inset, 0 22px 44px -34px rgba(31,61,43,.45); transition: transform .3s cubic-bezier(.2,.7,.2,1), box-shadow .3s, border-color .3s; }
    .pc::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none; opacity: 0; transition: opacity .3s; z-index: 2;
      background: linear-gradient(160deg, var(--gold-300), transparent 40%, transparent 60%, var(--accent));
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
    .pc:hover { transform: translateY(-8px); border-color: transparent; box-shadow: 0 34px 50px -30px rgba(31,61,43,.6), 0 0 40px -18px var(--accent); }
    .pc:hover::before { opacity: 1; }
    .media::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.45) 50%, transparent 65%); transform: translateX(-110%); transition: transform .9s ease; }
    .pc:hover .media::after { transform: translateX(110%); }
    .stock { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--ok); margin-top: -8px; }
    .stock i { width: 8px; height: 8px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 0 rgba(47,122,75,.5); animation: live 2s infinite; }
    .stock.out { color: var(--muted); } .stock.out i { animation: none; }
    @keyframes live { 70% { box-shadow: 0 0 0 7px rgba(47,122,75,0); } 100% { box-shadow: 0 0 0 0 rgba(47,122,75,0); } }
    .media { position: relative; display: block; aspect-ratio: 1 / 1.02; background: #fbf7ef; overflow: hidden; margin: 8px 8px 0; border-radius: 20px; }
    .media img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 40%; transition: transform .7s cubic-bezier(.2,.7,.2,1); }
    .media::before { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
      background: linear-gradient(to top, rgba(17,38,26,.78) 0%, rgba(17,38,26,.25) 28%, transparent 48%); }
    .pc:hover .media img { transform: scale(1.06); }
    .tagline { position: absolute; left: 16px; right: 16px; bottom: 14px; z-index: 2; color: #fff; font: italic 500 16.5px/1.3 var(--serif); text-shadow: 0 2px 10px rgba(0,0,0,.4);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .ribbon { position: absolute; top: 12px; left: 12px; z-index: 2; background: rgba(23,52,35,.88); backdrop-filter: blur(6px); border: 1px solid rgba(240,205,127,.5); color: var(--gold-300); font-size: 11.5px; font-weight: 700; letter-spacing: .04em; padding: 5px 10px; border-radius: 999px; }
    .off-tag { position: absolute; top: 12px; right: 12px; z-index: 2; background: linear-gradient(180deg, var(--gold-300), var(--gold-500)); box-shadow: 0 6px 14px -6px rgba(0,0,0,.4); color: var(--green-900); font-size: 11.5px; font-weight: 800; padding: 5px 9px; border-radius: 999px; }
    .body { padding: 16px 18px 20px; display: flex; flex-direction: column; gap: 12px; flex: 1; }
    .title { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    h3 { font-size: 23px; color: var(--green-800); letter-spacing: -.01em; }
    .title .alt { color: var(--gold-600); font-size: 14px; }
    .best { font-size: 13px; color: var(--muted); margin-top: -6px; min-height: 2.6em; }
    h3 { transition: color .2s; } .pc:hover h3 { color: var(--green-600); }
    .sizes { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 4px; padding: 4px; background: var(--sand); border-radius: 16px; }
    .sizes button { border: 0; background: transparent; border-radius: 12px; padding: 8px 6px; cursor: pointer; display: grid; gap: 1px; transition: all .2s; color: var(--ink); }
    .sizes button:hover:not(:disabled):not(.on) { background: rgba(255,255,255,.6); }
    .sizes button b { font-size: 15px; }
    .sizes button small { font-size: 11.5px; color: var(--muted); }
    .sizes button.on { background: #fff; box-shadow: 0 4px 12px -6px rgba(31,61,43,.45), inset 0 0 0 1.5px var(--green-700); }
    .sizes button.on b { color: var(--green-800); }
    .sizes button:disabled { opacity: .5; cursor: not-allowed; }
    .price-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: auto; }
    .price { font: 700 28px var(--serif); color: var(--green-900); margin-right: 6px; letter-spacing: -.01em; }
    .save { display: block; margin-top: 2px; font-size: 12px; font-weight: 700; color: var(--ok); }
    .cta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .cta .btn { height: 44px; padding: 0 10px; font-size: 14.5px; line-height: 1.15; }
    :host-context(html[lang=kn]) .cta .btn { font-size: 13.5px; }

    /* Phones: two cards side by side, so each one is slimmed down (details are on the oil's page). */
    @media (max-width: 720px) {
      .pc { border-radius: 20px; }
      .media { margin: 6px 6px 0; border-radius: 15px; }
      .media::before, .tagline, .best, .stock:not(.out) { display: none; }
      .ribbon, .off-tag { font-size: 10px; padding: 4px 8px; letter-spacing: 0; }
      .ribbon { top: 7px; left: 7px; }
      .off-tag { top: auto; right: auto; bottom: 7px; left: 7px; }
      .body { padding: 10px 10px 12px; gap: 9px; }
      .title { display: block; }
      h3 { font-size: 16.5px; line-height: 1.2; }
      .title .alt { display: block; font-size: 12.5px; margin-top: 2px; }
      .stock { margin-top: 0; font-size: 11.5px; }
      .sizes { border-radius: 13px; padding: 3px; gap: 3px; }
      .sizes button { padding: 6px 2px; border-radius: 10px; }
      .sizes button b { font-size: 13.5px; }
      .sizes button small { font-size: 10.5px; }
      .price-row { flex-direction: column; align-items: stretch; gap: 8px; }
      .price { font-size: 21px; margin-right: 4px; }
      .mrp { font-size: 12.5px; }
      .save { font-size: 11.5px; margin-top: 0; }
      .stepper { justify-content: space-between; }
      .cta { grid-template-columns: minmax(0, 1fr); gap: 6px; }
      .cta .btn, :host-context(html[lang=kn]) .cta .btn { height: 40px; font-size: 13px; padding: 0 6px; }
    }
  `],
})
export class ProductCardComponent {
  product = input.required<Product>();
  private cart = inject(CartService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  private router = inject(Router);

  private picked = signal<number | null>(null);
  qty = signal(1);

  variant = computed<Variant>(() => {
    const p = this.product();
    return p.variants.find(v => v.id === this.picked())
      ?? p.variants.find(v => v.inStock)
      ?? p.variants[0];
  });
  offPct = computed(() => {
    const v = this.variant();
    return v.mrp > v.price ? Math.round((1 - v.price / v.mrp) * 100) : 0;
  });
  inCart = computed(() => this.cart.qtyOf(this.variant().id));

  perLitre(v: Variant) { return Math.round(v.price / (v.litres || 1)); }
  pick(v: Variant) { this.picked.set(v.id); }

  add() {
    this.cart.add(this.product(), this.variant(), this.qty());
    this.qty.set(1);
  }

  buyNow() {
    // At least the quantity chosen on the card; tapping twice does not add it twice.
    const missing = this.qty() - this.inCart();
    if (missing > 0) this.cart.add(this.product(), this.variant(), missing);
    this.router.navigate(['/checkout']);
  }
}
