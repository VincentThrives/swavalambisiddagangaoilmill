import { CdnPipe } from '../../core/cdn.pipe';
import { OilArtPipe } from '../../core/oil-art';
import { statusMessageLink } from './status-message';
import { AssistantPanelComponent } from './assistant-panel.component';
import { ReviewsPanelComponent } from './reviews-panel.component';
import { TeamPanelComponent } from './team-panel.component';
import { Component, OnDestroy, OnInit, computed, inject, signal, effect, input } from '@angular/core';
import { DatePipe, KeyValuePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { TAB } from '../../core/back.service';
import { AuthService } from '../../core/auth.service';
import { InrPipe } from '../../core/inr.pipe';
import { Enquiry, Order, OrderStatus, Product, SHOP, STATUS_STEPS, payMethodLabel } from '../../core/models';

type Tab = 'orders' | 'products' | 'reviews' | 'enquiries' | 'assistant' | 'team';
const TABS: Tab[] = ['orders', 'products', 'reviews', 'enquiries', 'assistant', 'team'];

interface Stats {
  totalOrders: number; todayOrders: number; pendingOrders: number; revenue: number;
  litresSold: number; openEnquiries: number; unpaidOrders: number; pendingReviews: number; revenueByProduct: Record<string, number>;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, FormsModule, RouterLink, DatePipe, KeyValuePipe, InrPipe, AssistantPanelComponent, ReviewsPanelComponent, TeamPanelComponent],
  template: `
    <div class="shell">
      <header class="top">
        <div class="brand"><img [src]="shop.logo" alt="" width="36" height="36"><b>Mill dashboard</b></div>
        <nav>
          <button [class.on]="tab() === 'orders'" (click)="go('orders')">Orders @if (stats()?.pendingOrders) {<i>{{ stats()?.pendingOrders }}</i>}</button>
          <button [class.on]="tab() === 'products'" (click)="go('products')">Prices &amp; stock</button>
          <button [class.on]="tab() === 'reviews'" (click)="go('reviews')">Reviews @if (stats()?.pendingReviews) {<i>{{ stats()?.pendingReviews }}</i>}</button>
          <button [class.on]="tab() === 'enquiries'" (click)="go('enquiries')">Enquiries @if (stats()?.openEnquiries) {<i>{{ stats()?.openEnquiries }}</i>}</button>
          <button [class.on]="tab() === 'assistant'" (click)="go('assistant')">Assistant</button>
          @if (auth.isSuper()) {
            <button [class.on]="tab() === 'team'" (click)="go('team')">Team</button>
          }
        </nav>
        <div class="right">
          <span class="who">{{ auth.isSuper() ? '★ Super admin' : auth.session()?.name }}</span>
          <a routerLink="/" target="_blank">View shop ↗</a>
          <button class="btn btn-ghost" (click)="logout()">Log out</button>
        </div>
      </header>

      <div class="wrap body">
        @if (tab() !== 'team' && tab() !== 'reviews' && tab() !== 'assistant' && stats(); as s) {
          <div class="kpis">
            <div class="kpi"><small>Today's orders</small><b>{{ s.todayOrders }}</b></div>
            <div class="kpi"><small>To deliver</small><b>{{ s.pendingOrders }}</b></div>
            <div class="kpi"><small>Total orders</small><b>{{ s.totalOrders }}</b></div>
            <div class="kpi"><small>Revenue</small><b>{{ s.revenue | inr }}</b></div>
            <div class="kpi"><small>Litres sold</small><b>{{ s.litresSold }} L</b></div>
          </div>
        }
        @if (error()) { <div class="alert alert-err">{{ error() }}</div> }

        @switch (tab()) {
          @case ('orders') {
            <div class="bar">
              <input class="input search" placeholder="Search name, phone or order no" [ngModel]="q()" (ngModelChange)="q.set($event)">
              <div class="filters">
                <button [class.on]="filter() === 'OPEN'" (click)="filter.set('OPEN')">Open</button>
                @for (s of statuses; track s) {
                  <button [class.on]="filter() === s" (click)="filter.set(s)">{{ label(s) }}</button>
                }
                <button [class.on]="filter() === 'UNPAID'" (click)="filter.set('UNPAID')">Not paid @if (stats()?.unpaidOrders) {({{ stats()?.unpaidOrders }})}</button>
                <button [class.on]="filter() === 'ALL'" (click)="filter.set('ALL')">All</button>
              </div>
              <button class="btn btn-ghost" (click)="exportCsv()">⬇ Export CSV</button>
            </div>

            @if (justMoved(); as m) {
              <div class="moved" role="status">
                <span>✓ <b>{{ m.orderNo }}</b> is now <b>{{ label(m.status) }}</b></span>
                @if (updateLink(m); as link) { <a class="btn btn-wa" [href]="link" target="_blank" rel="noopener" (click)="justMoved.set(null)">Tell {{ m.customerName.trim().split(' ')[0] }} on WhatsApp</a> }
                <button type="button" (click)="justMoved.set(null)" aria-label="Close">✕</button>
              </div>
            }
            @if (visibleOrders().length === 0) {
              <div class="card empty">No orders here yet.</div>
            }
            <div class="orders">
              @for (o of visibleOrders(); track o.id) {
                <article class="card order" [class.cancelled]="o.status === 'CANCELLED'">
                  <div class="o-head">
                    <div>
                      <b class="no">{{ o.orderNo }}</b>
                      @if (o.paymentStatus === 'PAID') {
                        <span class="pay ok" [title]="(o.paymentRef || o.razorpayPaymentId) ?? ''">✓ Paid · {{ method(o.paymentMethod) }} · {{ o.gateway === 'PHONEPE' ? 'PhonePe' : 'Razorpay' }}</span>
                      } @else {
                        <span class="pay no">⏳ Not paid</span>
                      }
                      <small>{{ o.createdAt | date: 'd MMM, h:mm a' }} · {{ o.fulfilment === 'PICKUP' ? '🏭 Pickup' : '🚚 Delivery' }}</small>
                    </div>
                    @if (o.paymentStatus === 'PAID') {
                      <select class="input status" [ngModel]="o.status" (ngModelChange)="setStatus(o, $event)" [attr.data-s]="o.status">
                        @for (s of allStatuses; track s) { <option [value]="s">{{ label(s) }}</option> }
                      </select>
                    } @else if (o.status !== 'CANCELLED') {
                      <button class="btn btn-ghost" (click)="setStatus(o, 'CANCELLED')">Cancel unpaid order</button>
                    } @else {
                      <span class="pay no">Cancelled</span>
                    }
                  </div>
                  <div class="o-body">
                    <div class="cust">
                      <b>{{ o.customerName }}</b>
                      <span>{{ o.phone }}
                        <a [href]="'tel:' + o.phone">Call</a>
                        <a [href]="'https://wa.me/91' + o.phone" target="_blank" rel="noopener">WhatsApp</a>
                      </span>
                      @if (o.fulfilment === 'DELIVERY') { <small>{{ o.address }}, {{ o.city }} {{ o.pincode }}</small> }
                      @if (updateLink(o); as link) { <small class="ask"><a [href]="link" target="_blank" rel="noopener">💬 Send "{{ label(o.status) }}" update</a>@if (o.statusTimes?.[o.status]; as at) { <span> since {{ at | date: 'd MMM, h:mm a' }}</span> }</small> }
                      @if (o.status === 'DELIVERED') {
                        <small class="ask"><a [href]="askReview(o)" target="_blank" rel="noopener">★ Ask for a review on WhatsApp</a>
                          @if (o.reviewAskedWhatsapp || o.reviewAskedSms) { <span>✓ Asked automatically by {{ [o.reviewAskedWhatsapp ? 'WhatsApp' : '', o.reviewAskedSms ? 'SMS' : ''].filter(Boolean).join(' and ') }}</span> }
                        </small>
                      }
                      @if (o.notes) { <small class="note">📝 {{ o.notes }}</small> }
                    </div>
                    <ul>
                      @for (i of o.items; track i.id) { <li>{{ i.productName }} <b>{{ i.size }} × {{ i.qty }}</b><span>{{ i.lineTotal | inr }}</span></li> }
                      @if (o.deliveryFee) { <li>Delivery<span>{{ o.deliveryFee | inr }}</span></li> }
                      <li class="tot">Total<span>{{ o.total | inr }}</span></li>
                    </ul>
                  </div>
                </article>
              }
            </div>
          }

          @case ('products') {
            <p class="hint">Change prices or mark a size sold out. Changes go live on the shop immediately.</p>
            <div class="products">
              @for (p of products(); track p.id) {
                <article class="card prod">
                  <div class="p-head">
                    <img [src]="(p.variants[0].imageUrl || p.imageUrl) | cdn: 60 : (p | oilArt)" alt="">
                    <div class="grow">
                      <input class="input name" [(ngModel)]="p.name">
                      <input class="input" [(ngModel)]="p.badge" placeholder="Ribbon (e.g. Best seller)">
                    </div>
                    <label class="switch"><input type="checkbox" [(ngModel)]="p.active"> Show on shop</label>
                  </div>
                  <table>
                    <thead><tr><th>Size</th><th>Price ₹</th><th>MRP ₹</th><th>In stock</th></tr></thead>
                    <tbody>
                      @for (v of p.variants; track v.id) {
                        <tr>
                          <td><b>{{ v.size }}</b></td>
                          <td><input class="input" type="number" min="1" [(ngModel)]="v.price"></td>
                          <td><input class="input" type="number" min="0" [(ngModel)]="v.mrp"></td>
                          <td><input type="checkbox" [(ngModel)]="v.inStock"></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                  <details>
                    <summary>Description &amp; image</summary>
                    <div class="field"><label>Tagline</label><input class="input" [(ngModel)]="p.tagline"></div>
                    <div class="field"><label>Best for</label><input class="input" [(ngModel)]="p.bestFor"></div>
                    <div class="field"><label>Description</label><textarea class="input" rows="3" [(ngModel)]="p.description"></textarea></div>
                    <div class="field"><label>Image URL</label><input class="input" [(ngModel)]="p.imageUrl"></div>
                  </details>
                  <div class="p-foot">
                    @if (saved() === p.id) { <span class="ok">✓ Saved</span> }
                    <button class="btn btn-primary" (click)="save(p)">Save changes</button>
                  </div>
                </article>
              }
            </div>
          }

          @case ('enquiries') {
            @if (enquiries().length === 0) { <div class="card empty">No enquiries yet.</div> }
            <div class="enqs">
              @for (e of enquiries(); track e.id) {
                <article class="card enq" [class.handled]="e.handled">
                  <div class="e-head">
                    <div><b>{{ e.name }}</b> · {{ e.phone }} <span class="kind">{{ e.kind }}</span></div>
                    <small>{{ e.createdAt | date: 'd MMM, h:mm a' }}</small>
                  </div>
                  <p>{{ e.message }}</p>
                  <div class="e-foot">
                    <a class="btn btn-ghost" [href]="'tel:' + e.phone">Call</a>
                    <a class="btn btn-wa" [href]="'https://wa.me/91' + e.phone" target="_blank" rel="noopener">WhatsApp</a>
                    <label><input type="checkbox" [ngModel]="e.handled" (ngModelChange)="mark(e, $event)"> Handled</label>
                  </div>
                </article>
              }
            </div>
          }
          @case ('reviews') { <app-reviews-panel (changed)="refresh(false)" /> }
          @case ('assistant') { <app-assistant-panel /> }
          @case ('team') {
            @if (auth.isSuper()) { <app-team-panel /> }
          }
        }

        @if (tab() !== 'team' && tab() !== 'reviews' && tab() !== 'assistant' && stats()?.revenueByProduct; as rbp) {
          <section class="card mix">
            <h3>Sales by oil</h3>
            @for (r of rbp | keyvalue; track r.key) {
              <div class="mrow"><span>{{ r.key }}</span><div class="barv"><i [style.width.%]="pct(+r.value)"></i></div><b>{{ +r.value | inr }}</b></div>
            } @empty { <p class="hint">No sales yet.</p> }
          </section>
        }
      </div>
    </div>
  `,
  styles: [`
    .shell { min-height: 100vh; background: #f6f3ec; }
    .top { position: sticky; top: 0; z-index: 10; background: var(--green-900); color: #fff; display: flex; align-items: center; gap: 20px; padding: 10px 20px; flex-wrap: wrap; }
    .brand { display: flex; align-items: center; gap: 10px; font-family: var(--serif); font-size: 18px; }
    .who { font-size: 13px; color: var(--gold-300); font-weight: 600; }
    .brand img { border-radius: 50%; background: #fff; }
    nav { display: flex; gap: 4px; overflow-x: auto; max-width: 100%; scrollbar-width: none; }
    nav button { white-space: nowrap; flex: none; }
    nav button { background: transparent; border: 0; color: #fff; opacity: .7; padding: 10px 14px; border-radius: 10px; cursor: pointer; font-weight: 600; }
    nav button.on { opacity: 1; background: rgba(255,255,255,.12); }
    nav i { font-style: normal; background: var(--gold-500); color: var(--green-900); border-radius: 10px; padding: 0 7px; margin-left: 6px; font-size: 12px; }
    .right { margin-left: auto; display: flex; gap: 12px; align-items: center; }
    .right a { opacity: .8; font-size: 14px; }
    .right .btn { height: 38px; color: #fff; border-color: rgba(255,255,255,.3); }
    .body { padding: 22px 0 60px; display: grid; gap: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
    .kpi { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; }
    .kpi small { color: var(--muted); font-size: 12.5px; }
    .kpi b { display: block; font-size: 24px; font-family: var(--serif); color: var(--green-800); }
    .bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .search { max-width: 300px; height: 42px; }
    .filters { display: flex; gap: 4px; flex-wrap: wrap; }
    .filters button { border: 1px solid var(--line); background: #fff; border-radius: 999px; padding: 7px 12px; cursor: pointer; font-size: 13px; }
    .filters button.on { background: var(--green-700); color: #fff; border-color: var(--green-700); }
    .bar .btn { height: 40px; margin-left: auto; }
    .empty { padding: 30px; text-align: center; color: var(--muted); }
    .orders, .enqs { display: grid; gap: 12px; }
    .order { padding: 16px 18px; }
    .order.cancelled { opacity: .6; }
    .o-head { display: flex; justify-content: space-between; gap: 12px; align-items: center; border-bottom: 1px dashed var(--line); padding-bottom: 10px; margin-bottom: 10px; }
    .no { font-family: var(--serif); font-size: 18px; color: var(--green-700); margin-right: 8px; }
    .o-head small { color: var(--muted); }
    .status { width: auto; height: 38px; font-weight: 700; }
    .status[data-s="PLACED"] { background: var(--gold-100); }
    .status[data-s="DELIVERED"] { background: var(--green-100); }
    .status[data-s="CANCELLED"] { background: #fbe9e5; }
    .o-body { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .cust { display: grid; gap: 2px; font-size: 14.5px; }
    .cust a { color: var(--green-600); font-weight: 600; margin-left: 8px; }
    .cust small { color: var(--muted); }
    .ask a { margin-left: 0; }
    .moved { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); width: min(640px, calc(100vw - 24px)); z-index: 30; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; padding: 12px 16px; border-radius: 16px; background: var(--green-100); border: 1px solid var(--green-600); box-shadow: var(--shadow-md); }
    .moved span { flex: 1; min-width: 180px; }
    .moved .btn { height: 42px; font-size: 14px; }
    .moved > button { width: 36px; height: 36px; border: 0; border-radius: 50%; background: transparent; cursor: pointer; }
    .note { color: var(--gold-600) !important; }
    .o-body ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 14.5px; }
    .o-body li { display: flex; gap: 6px; }
    .o-body li span { margin-left: auto; }
    .o-body li.tot { font-weight: 800; border-top: 1px solid var(--line); padding-top: 4px; }
    .hint { color: var(--muted); }
    .products { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
    .prod { padding: 16px; display: grid; gap: 12px; }
    .p-head { display: flex; gap: 12px; align-items: center; }
    .p-head img { width: 64px; height: 64px; border-radius: 12px; object-fit: cover; }
    .grow { flex: 1; display: grid; gap: 6px; }
    .grow .input { height: 38px; }
    .name { font-weight: 700; }
    .switch { font-size: 13px; display: flex; gap: 6px; align-items: center; white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 12px; color: var(--muted); font-weight: 600; padding: 4px; }
    td { padding: 4px; }
    td .input { height: 38px; }
    td input[type=checkbox], .switch input { width: 18px; height: 18px; accent-color: var(--green-700); }
    details summary { cursor: pointer; color: var(--green-600); font-weight: 600; font-size: 14px; }
    details .field { margin-top: 8px; }
    .p-foot { display: flex; justify-content: flex-end; align-items: center; gap: 12px; }
    .ok { color: var(--ok); font-weight: 600; }
    .pay { display: inline-block; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 999px; margin-right: 8px; }
    .pay.ok { background: var(--green-100); }
    .pay.no { background: var(--gold-100); color: #7a5a14; }
    .enq { padding: 16px 18px; display: grid; gap: 8px; }
    .enq.handled { opacity: .6; }
    .e-head { display: flex; justify-content: space-between; gap: 10px; }
    .e-head small { color: var(--muted); }
    .kind { background: var(--sand); padding: 2px 8px; border-radius: 6px; font-size: 12.5px; margin-left: 6px; }
    .e-foot { display: flex; gap: 8px; align-items: center; }
    .e-foot .btn { height: 36px; font-size: 14px; }
    .e-foot label { margin-left: auto; display: flex; gap: 6px; align-items: center; }
    .mix { padding: 18px; display: grid; gap: 10px; }
    .mix h3 { font-size: 18px; }
    .mrow { display: grid; grid-template-columns: 180px 1fr 100px; gap: 10px; align-items: center; font-size: 14px; }
    .mrow b { text-align: right; }
    .barv { height: 10px; background: var(--sand); border-radius: 5px; overflow: hidden; }
    .barv i { display: block; height: 100%; background: var(--gold-500); border-radius: 5px; }
    @media (max-width: 900px) {
      .kpis { grid-template-columns: repeat(2, 1fr); }
      .o-body, .products { grid-template-columns: 1fr; }
      .mrow { grid-template-columns: 110px 1fr 80px; }
    }
  `],
})
export class AdminPage implements OnInit, OnDestroy {
  private api = inject(ApiService);
  auth = inject(AuthService);
  private router = inject(Router);
  shop = SHOP;
  method = payMethodLabel;
  readonly Boolean = Boolean;
  updateLink = statusMessageLink;
  /** The order whose status was just changed. It may have left the list on screen, so its WhatsApp button is shown on top. */
  justMoved = signal<Order | null>(null);
  /** Opens WhatsApp with the message typed in; the person at the mill presses send. Free, and works without any setup. */
  askReview(o: Order) {
    const text = `Namaste ${o.customerName.trim().split(/\s+/)[0]}, thank you for buying from ${SHOP.name}. How was your oil? Please rate it here: ${location.origin}/track?no=${o.orderNo}`;
    return `https://wa.me/91${o.phone}?text=${encodeURIComponent(text)}`;
  }

  tab = signal<Tab>('orders');
  /** The tab in the address (?tab=…), so back returns to the tab before. */
  tabParam = input<string | undefined>(undefined, { alias: 'tab' });
  private route = inject(ActivatedRoute);
  private followAddress = effect(() => {
    const t = this.tabParam() as Tab;
    this.tab.set(TABS.includes(t) && (t !== 'team' || this.auth.isSuper()) ? t : 'orders');
  }, { allowSignalWrites: true });

  go(t: Tab) {
    if (t === this.tab()) return;
    this.tab.set(t);
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: t === 'orders' ? null : t }, queryParamsHandling: 'merge', info: TAB });
  }
  stats = signal<Stats | null>(null);
  orders = signal<Order[]>([]);
  products = signal<Product[]>([]);
  enquiries = signal<Enquiry[]>([]);
  error = signal<string | null>(null);
  saved = signal<number | null>(null);
  filter = signal<OrderStatus | 'OPEN' | 'UNPAID' | 'ALL'>('OPEN');
  q = signal('');
  private timer?: ReturnType<typeof setInterval>;

  statuses: OrderStatus[] = STATUS_STEPS.map(s => s.key);
  allStatuses: OrderStatus[] = [...this.statuses, 'CANCELLED'];

  visibleOrders = computed(() => {
    const f = this.filter();
    const q = this.q().trim().toLowerCase();
    return this.orders()
      .filter(o => f === 'ALL' ? true
        : f === 'UNPAID' ? o.paymentStatus !== 'PAID' && o.status !== 'CANCELLED'
        : f === 'OPEN' ? o.paymentStatus === 'PAID' && !['DELIVERED', 'CANCELLED'].includes(o.status)
        : o.status === f)
      .filter(o => !q || [o.orderNo, o.customerName, o.phone].some(x => x.toLowerCase().includes(q)));
  });

  ngOnInit() {
    this.refresh();
    this.timer = setInterval(() => this.refresh(false), 60_000);
  }

  ngOnDestroy() { clearInterval(this.timer); }

  refresh(all = true) {
    this.api.stats().subscribe({ next: s => this.stats.set(s), error: e => this.error.set(errorMessage(e)) });
    this.api.adminOrders().subscribe({ next: o => this.orders.set(o) });
    if (all) {
      this.api.adminProducts().subscribe({ next: p => this.products.set(p) });
      this.api.enquiries().subscribe({ next: e => this.enquiries.set(e) });
    }
  }

  label(s: OrderStatus) {
    return s === 'CANCELLED' ? 'Cancelled' : STATUS_STEPS.find(x => x.key === s)?.label ?? s;
  }

  setStatus(o: Order, s: OrderStatus) {
    const show = (x: Order) => this.orders.update(list => list.map(y => y.id === o.id ? x : y));
    this.error.set(null);
    show({ ...o, status: s }); // shown at once; put back if the server refuses, or the dropdown would keep the wrong status
    this.api.setStatus(o.orderNo, s).subscribe({
      next: u => {
        this.orders.update(list => list.map(x => x.id === u.id ? u : x));
        this.justMoved.set(u);
        this.api.stats().subscribe(st => this.stats.set(st));
      },
      error: e => { show(o); this.error.set(errorMessage(e)); },
    });
  }

  save(p: Product) {
    this.error.set(null);
    this.api.updateProduct(p.id, {
      name: p.name, badge: p.badge ?? '', active: p.active, tagline: p.tagline, bestFor: p.bestFor,
      description: p.description, imageUrl: p.imageUrl,
      variants: p.variants.map(v => ({ id: v.id, price: v.price, mrp: v.mrp, inStock: v.inStock })),
    }).subscribe({
      next: u => {
        this.products.update(list => list.map(x => x.id === u.id ? u : x));
        this.saved.set(p.id);
        setTimeout(() => this.saved.set(null), 2500);
      },
      error: e => this.error.set(errorMessage(e)),
    });
  }

  mark(e: Enquiry, handled: boolean) {
    this.api.markEnquiry(e.id, handled).subscribe(u => {
      this.enquiries.update(l => l.map(x => x.id === u.id ? u : x));
      this.api.stats().subscribe(st => this.stats.set(st));
    });
  }

  pct(v: number) {
    const rbp = this.stats()?.revenueByProduct ?? {};
    const max = Math.max(1, ...Object.values(rbp).map(Number));
    return (v / max) * 100;
  }

  exportCsv() {
    // Customers type these values: a leading = + - @ would run as a formula in Excel, so it gets a ' in front.
    const esc = (s: unknown) => `"${String(s ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [['Order no', 'Date', 'Status', 'Name', 'Phone', 'Fulfilment', 'Payment', 'Address', 'Pincode', 'Items', 'Total']];
    for (const o of this.visibleOrders()) {
      rows.push([o.orderNo, new Date(o.createdAt).toLocaleString('en-IN'), o.status, o.customerName, o.phone, o.fulfilment,
        o.paymentStatus === 'PAID' ? `Paid (${this.method(o.paymentMethod)}, ${o.gateway ?? ''}) ${o.paymentRef ?? o.razorpayPaymentId ?? ''}` : 'Not paid', `${o.address ?? ''} ${o.city ?? ''}`.trim(), o.pincode ?? '',
        o.items.map(i => `${i.productName} ${i.size} x${i.qty}`).join('; '), String(o.total)]);
    }
    const blob = new Blob(['﻿' + rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  logout() {
    const back = this.auth.loginPath();
    this.auth.logout();
    this.router.navigate([back]);
  }
}
