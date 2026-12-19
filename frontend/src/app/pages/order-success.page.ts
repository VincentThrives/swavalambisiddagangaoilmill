import { Component, computed, inject, input, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order, SHOP, waLink } from '../core/models';
import { OrderViewComponent } from '../components/order-view.component';
import { I18nService } from '../core/i18n.service';

const EN = {
  thanks: 'Thank you', placed: ['Your order ', " is placed. We'll call you shortly to confirm the delivery time."],
  sendWa: 'Send order on WhatsApp', track: 'Track order',
  saveNo: 'Save your order number to track it later. Questions? Call', continueShopping: 'Continue shopping',
  waMsg: (orderNo: string, lines: string, total: number, name: string) => `Hello, I placed order ${orderNo}.\n${lines}\nTotal: ₹${total}\nName: ${name}`,
};
const KN: typeof EN = {
  thanks: 'ಧನ್ಯವಾದಗಳು', placed: ['ನಿಮ್ಮ ಆರ್ಡರ್ ', ' ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಡೆಲಿವರಿ ಸಮಯ ಖಚಿತಪಡಿಸಲು ನಾವು ಶೀಘ್ರದಲ್ಲೇ ಕರೆ ಮಾಡುತ್ತೇವೆ.'],
  sendWa: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಕಳುಹಿಸಿ', track: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
  saveNo: 'ನಂತರ ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಆರ್ಡರ್ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ. ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ಕರೆ ಮಾಡಿ:', continueShopping: 'ಖರೀದಿ ಮುಂದುವರಿಸಿ',
  waMsg: (orderNo: string, lines: string, total: number, name: string) => `ನಮಸ್ಕಾರ, ನಾನು ಆರ್ಡರ್ ಮಾಡಿದ್ದೇನೆ. ಆರ್ಡರ್ ಸಂಖ್ಯೆ: ${orderNo}.\n${lines}\nಒಟ್ಟು: ₹${total}\nಹೆಸರು: ${name}`,
};

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [RouterLink, OrderViewComponent],
  template: `
    @let t = tx();
    <div class="wrap page">
      <div class="hero reveal">
        <div class="tick">✓</div>
        <h1>{{ t.thanks }}{{ order() ? ', ' + firstName() : '' }}!</h1>
        <p>{{ t.placed[0] }}<b>{{ orderNo() }}</b>{{ t.placed[1] }}</p>
        <div class="cta">
          @if (order()) {
            <a class="btn btn-wa btn-lg" [href]="waText()" target="_blank" rel="noopener">{{ t.sendWa }}</a>
          }
          <a class="btn btn-ghost btn-lg" routerLink="/track" [queryParams]="{ no: orderNo() }">{{ t.track }}</a>
        </div>
        <small>{{ t.saveNo }} <a [href]="'tel:' + shop.phone">{{ shop.phone }}</a></small>
      </div>

      @if (order(); as o) {
        <app-order-view [order]="o" (updated)="order.set($event)" />
      }
      <div class="more"><a routerLink="/" class="btn btn-primary">{{ t.continueShopping }}</a></div>
    </div>
  `,
  styles: [`
    .page { padding: 40px 0 60px; max-width: 760px; }
    .hero { text-align: center; display: grid; gap: 12px; justify-items: center; margin-bottom: 28px; }
    .tick { width: 78px; height: 78px; border-radius: 50%; background: var(--ok); color: #fff; font-size: 40px; display: grid; place-items: center; box-shadow: 0 0 0 12px rgba(47,122,75,.12); animation: pop .5s ease; }
    @keyframes pop { 0% { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.1); } }
    h1 { font-size: clamp(30px, 4vw, 42px); color: var(--green-800); }
    p { color: #4a463d; font-size: 17px; max-width: 520px; }
    .cta { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 6px; }
    small { color: var(--muted); }
    small a { color: var(--green-600); font-weight: 600; }
    .more { text-align: center; margin-top: 24px; }
  `],
})
export class OrderSuccessPage implements OnInit {
  orderNo = input.required<string>();
  order = signal<Order | null>(null);
  shop = SHOP;
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);

  firstName = computed(() => this.order()?.customerName.split(' ')[0] ?? '');

  ngOnInit() {
    try {
      const o = JSON.parse(sessionStorage.getItem('sso-last-order') || 'null') as Order | null;
      if (o && o.orderNo === this.orderNo()) this.order.set(o);
    } catch { /* ignore */ }
  }

  waText() {
    const o = this.order()!;
    const lines = o.items.map(i => `• ${i.productName} ${i.size} × ${i.qty}`).join('\n');
    return waLink(this.tx().waMsg(o.orderNo, lines, o.total, o.customerName));
  }
}
