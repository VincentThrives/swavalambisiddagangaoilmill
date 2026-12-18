import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService, FREE_DELIVERY_ABOVE } from '../core/cart.service';
import { InrPipe } from '../core/inr.pipe';
import { I18nService } from '../core/i18n.service';

const EN = {
  yourCart: 'Your cart', item: 'item', items: 'items', closeCart: 'Close cart', empty: 'Your cart is empty.', browse: 'Browse oils',
  addMore: ['Add ', ' more for '], freeDelivery: 'free delivery', unlocked: ["You've unlocked ", ''],
  can: 'can', each: 'each', decrease: 'Decrease', increase: 'Increase', remove: 'Remove',
  youSave: ['You save ', ' vs MRP'], subtotal: 'Subtotal', checkout: 'Checkout', continueShopping: 'Continue shopping',
};
const KN: typeof EN = {
  yourCart: 'ನಿಮ್ಮ ಕಾರ್ಟ್', item: 'ವಸ್ತು', items: 'ವಸ್ತುಗಳು', closeCart: 'ಕಾರ್ಟ್ ಮುಚ್ಚಿ', empty: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿ ಇದೆ.', browse: 'ಎಣ್ಣೆಗಳನ್ನು ನೋಡಿ',
  addMore: ['ಇನ್ನೂ ', ' ಸೇರಿಸಿದರೆ '], freeDelivery: 'ಉಚಿತ ಡೆಲಿವರಿ', unlocked: ['ನಿಮಗೆ ', ' ಸಿಕ್ಕಿದೆ'],
  can: 'ಕ್ಯಾನ್', each: 'ಒಂದಕ್ಕೆ', decrease: 'ಕಡಿಮೆ ಮಾಡಿ', increase: 'ಹೆಚ್ಚಿಸಿ', remove: 'ತೆಗೆದುಹಾಕಿ',
  youSave: ['MRP ಗಿಂತ ', ' ಉಳಿತಾಯ'], subtotal: 'ಉಪಮೊತ್ತ', checkout: 'ಚೆಕ್‌ಔಟ್', continueShopping: 'ಖರೀದಿ ಮುಂದುವರಿಸಿ',
};

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, RouterLink, InrPipe],
  template: `
    @let t = tx();
    <div class="scrim" [class.open]="cart.drawerOpen()" (click)="close()"></div>
    <aside class="drawer" [class.open]="cart.drawerOpen()" [attr.aria-label]="t.yourCart">
      <header>
        <h3>{{ t.yourCart }} <small>{{ cart.count() }} {{ cart.count() === 1 ? t.item : t.items }}</small></h3>
        <button class="x" (click)="close()" [attr.aria-label]="t.closeCart">✕</button>
      </header>

      @if (cart.lines().length === 0) {
        <div class="empty">
          <div class="drop">🫙</div>
          <p>{{ t.empty }}</p>
          <a routerLink="/" fragment="oils" class="btn btn-primary" (click)="close()">{{ t.browse }}</a>
        </div>
      } @else {
        <div class="progress">
          @if (cart.toFreeDelivery() > 0) {
            <span>{{ t.addMore[0] }}<b>{{ cart.toFreeDelivery() | inr }}</b>{{ t.addMore[1] }}<b>{{ t.freeDelivery }}</b></span>
          } @else {
            <span>🎉 {{ t.unlocked[0] }}<b>{{ t.freeDelivery }}</b>{{ t.unlocked[1] }}</span>
          }
          <div class="track"><i [style.width.%]="pct()"></i></div>
        </div>

        <ul class="lines">
          @for (l of cart.lines(); track l.variantId) {
            <li>
              <img [src]="l.imageUrl | cdn: 80 : (l | oilArt: l.size)" [alt]="i18n.isKn() ? l.nameKn || l.name : l.name" loading="lazy">
              <div class="info">
                <strong>{{ i18n.isKn() ? l.nameKn || l.name : l.name }}</strong>
                <small>{{ l.size }} {{ t.can }} · {{ l.price | inr }} {{ t.each }}</small>
                <div class="row">
                  <div class="stepper">
                    <button (click)="cart.setQty(l.variantId, l.qty - 1)" [attr.aria-label]="t.decrease">−</button>
                    <span>{{ l.qty }}</span>
                    <button (click)="cart.setQty(l.variantId, l.qty + 1)" [attr.aria-label]="t.increase">+</button>
                  </div>
                  <b>{{ l.price * l.qty | inr }}</b>
                </div>
              </div>
              <button class="rm" (click)="cart.remove(l.variantId)" [attr.aria-label]="t.remove">✕</button>
            </li>
          }
        </ul>

        <footer>
          @if (cart.savings() > 0) {
            <div class="save">{{ t.youSave[0] }}{{ cart.savings() | inr }}{{ t.youSave[1] }}</div>
          }
          <div class="sum"><span>{{ t.subtotal }} ({{ cart.litres() }} L)</span><b>{{ cart.subtotal() | inr }}</b></div>
          <a routerLink="/checkout" class="btn btn-gold btn-lg btn-block" (click)="close()">{{ t.checkout }} · {{ cart.subtotal() | inr }}</a>
          <button class="btn btn-ghost btn-block" (click)="close()">{{ t.continueShopping }}</button>
        </footer>
      }
    </aside>
  `,
  styles: [`
    .scrim { position: fixed; inset: 0; background: rgba(16,36,25,.45); opacity: 0; pointer-events: none; transition: opacity .25s; z-index: 70; }
    .scrim.open { opacity: 1; pointer-events: auto; }
    .drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(420px, 100%); background: var(--cream); z-index: 71; transform: translateX(105%); transition: transform .32s cubic-bezier(.2,.8,.2,1); display: flex; flex-direction: column; box-shadow: var(--shadow-lg); }
    .drawer.open { transform: none; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 20px 22px; border-bottom: 1px solid var(--line); }
    header h3 { font-size: 22px; }
    header small { font-family: var(--sans); font-size: 13px; color: var(--muted); font-weight: 500; margin-left: 6px; }
    .x { width: 38px; height: 38px; border-radius: 50%; border: 0; background: var(--sand); cursor: pointer; }
    .empty { margin: auto; text-align: center; display: grid; gap: 14px; justify-items: center; padding: 30px; color: var(--muted); }
    .drop { font-size: 52px; }
    .progress { padding: 14px 22px; font-size: 13.5px; background: var(--gold-100); }
    .track { height: 6px; border-radius: 3px; background: rgba(0,0,0,.08); margin-top: 8px; overflow: hidden; }
    .track i { display: block; height: 100%; background: linear-gradient(90deg, var(--gold-500), var(--ok)); transition: width .4s; }
    .lines { list-style: none; margin: 0; padding: 8px 22px; overflow: auto; flex: 1; }
    .lines li { display: flex; gap: 12px; padding: 14px 0; border-bottom: 1px dashed var(--line); position: relative; }
    .lines img { width: 72px; height: 72px; object-fit: cover; border-radius: 14px; background: #fff; }
    .info { flex: 1; display: grid; gap: 2px; }
    .info small { color: var(--muted); }
    .row { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; }
    .stepper { height: 34px; }
    .stepper button { width: 32px; }
    .rm { position: absolute; top: 12px; right: 0; border: 0; background: none; color: var(--muted); cursor: pointer; }
    footer { padding: 16px 22px 22px; border-top: 1px solid var(--line); display: grid; gap: 10px; background: #fff; }
    .save { color: var(--ok); font-weight: 600; font-size: 14px; }
    .sum { display: flex; justify-content: space-between; font-size: 16px; }
  `],
})
export class CartDrawerComponent {
  cart = inject(CartService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  pct = () => Math.min(100, (this.cart.subtotal() / FREE_DELIVERY_ABOVE) * 100);
  close() { this.cart.drawerOpen.set(false); }
  @HostListener('document:keydown.escape') onEsc() { this.close(); }
}
