import { Component, OnDestroy, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminReview, ReviewStatus, ShopOptions } from '../../core/models';
import { StarsComponent } from '../../components/stars.component';

/** A review photo for staff. Waiting photos are private, so it is fetched with the staff login instead of a plain link. */
@Component({
  selector: 'app-staff-photo',
  standalone: true,
  template: `@if (url(); as u) { <a [href]="u" target="_blank"><img [src]="u" alt="Customer photo"></a> } @else { <span class="skeleton"></span> }`,
  styles: [`img, span { display: block; width: 96px; height: 96px; border-radius: 12px; object-fit: cover; }`],
})
export class StaffPhotoComponent implements OnInit, OnDestroy {
  id = input.required<string>();
  private api = inject(ApiService);
  url = signal<string | null>(null);
  private load?: { unsubscribe(): void };
  ngOnInit() {
    this.load = this.api.staffReviewPhoto(this.id()).subscribe({ next: b => this.url.set(URL.createObjectURL(b)), error: () => {} });
  }
  ngOnDestroy() {
    this.load?.unsubscribe();
    if (this.url()) URL.revokeObjectURL(this.url()!);
  }
}

type Switch = 'reviewPhotos' | 'reviewWhatsapp' | 'reviewSms';

@Component({
  selector: 'app-reviews-panel',
  standalone: true,
  imports: [DatePipe, FormsModule, StarsComponent, StaffPhotoComponent],
  template: `
    @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }

    @if (auth.isSuper() && options(); as o) {
      <section class="card opts">
        <div class="oh"><h3>Review settings</h3><span>★ Super admin only</span></div>
        <div class="switches">
          @for (s of switches; track s.key) {
            @let ready = s.ready ? o[s.ready] : true;
            <div class="sw" [class.on]="o[s.key]">
              <span class="ic" aria-hidden="true">{{ s.icon }}</span>
              <div><b [id]="s.key">{{ s.title }}</b><p>{{ o[s.key] ? s.on : s.off }}</p>
                @if (!ready) { <small>Needs setup: {{ s.setup }}</small> }
              </div>
              <button type="button" role="switch" [attr.aria-checked]="o[s.key]" [attr.aria-labelledby]="s.key" [disabled]="saving() || (!ready && !o[s.key])" (click)="flip(s.key)"><i></i></button>
            </div>
          }
        </div>
      </section>
    }

    <div class="filters">
      @for (f of filters; track f.key) {
        <button [class.on]="filter() === f.key" (click)="filter.set(f.key)">{{ f.label }} ({{ count(f.key) }})</button>
      }
    </div>

    @if (loaded() && !visible().length) {
      <div class="card empty"><span>★</span><b>{{ filter() === 'PENDING' ? 'No reviews are waiting' : 'No reviews here yet' }}</b><p>Customers can review an oil after its order is marked Delivered.</p></div>
    }
    <div class="list">
      @for (r of visible(); track r.id) {
        <article class="card rev" [attr.data-s]="r.status">
          <header>
            <div><app-stars [value]="r.rating" [size]="20" /><b class="oil">{{ r.productName }} {{ r.size }}</b></div>
            <span class="st">{{ statusName[r.status] }}</span>
          </header>
          @if (r.comment) { <p class="say">{{ r.comment }}</p> } @else { <p class="say none">Stars only, no message</p> }
          @if (r.photos.length) {
            <div class="pics">
              @for (p of r.photos; track p) {
                <div><app-staff-photo [id]="p" /><button type="button" (click)="removePhoto(r, p)" aria-label="Delete this photo" title="Delete this photo">✕</button></div>
              }
            </div>
          }
          <small class="by"><b>{{ r.customerName }}</b> · {{ r.phone }} @if (r.city) { · {{ r.city }} } · {{ r.orderNo }} · {{ r.createdAt | date: 'd MMM y, h:mm a' }}</small>

          @if (replying() === r.id) {
            <form class="reply" (ngSubmit)="change(r, { reply: text })">
              <textarea class="input" name="reply" rows="2" maxlength="600" [(ngModel)]="text" placeholder="Your public reply, e.g. Thank you! Happy you liked it." aria-label="Public reply"></textarea>
              <div><button type="button" class="btn btn-ghost" (click)="replying.set(null)">Cancel</button><button class="btn btn-primary" [disabled]="saving()">Save reply</button></div>
            </form>
          } @else if (r.reply) { <div class="said"><b>Your reply</b> {{ r.reply }}</div> }

          <footer>
            @if (r.status !== 'APPROVED') { <button class="btn btn-primary" [disabled]="saving()" (click)="change(r, { status: 'APPROVED' })">✓ Approve</button> }
            @if (r.status !== 'HIDDEN') { <button class="btn btn-ghost" [disabled]="saving()" (click)="change(r, { status: 'HIDDEN' })">Hide</button> }
            @if (replying() !== r.id) { <button class="btn btn-ghost" (click)="startReply(r)">{{ r.reply ? 'Edit reply' : 'Reply' }}</button> }
          </footer>
        </article>
      }
    </div>
  `,
  styles: [`
    :host { display: grid; gap: 16px; }
    .opts { padding: 20px; display: grid; gap: 14px; background: radial-gradient(60% 140% at 100% 0%, rgba(240,205,127,.35), transparent 60%), #fff; }
    .oh { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .oh h3 { font-size: 20px; color: var(--green-800); }
    .oh span { font-size: 12px; font-weight: 700; color: #7a5a14; background: var(--gold-100); padding: 4px 10px; border-radius: 999px; }
    .switches { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .sw { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: start; border: 1.5px solid var(--line); border-radius: 16px; padding: 14px; background: #fff; transition: border-color .2s, background .2s; }
    .sw.on { border-color: var(--green-600); background: #f4f9f5; }
    .sw .ic { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; background: var(--sand); font-size: 18px; }
    .sw p { font-size: 13px; color: var(--muted); margin-top: 3px; line-height: 1.45; }
    .sw small { display: block; margin-top: 6px; font-size: 12px; color: #7a5a14; background: var(--gold-100); border-radius: 8px; padding: 5px 8px; }
    .sw button { width: 52px; height: 30px; border-radius: 999px; border: 0; padding: 3px; background: #cfc8b8; cursor: pointer; transition: background .2s; }
    .sw button i { display: block; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,.25); transition: transform .2s; }
    .sw button[aria-checked=true] { background: var(--ok); }
    .sw button[aria-checked=true] i { transform: translateX(22px); }
    .sw button:disabled { opacity: .5; cursor: not-allowed; }
    .sw button:focus-visible { outline: 3px solid var(--gold-500); outline-offset: 2px; }
    .filters { display: flex; gap: 6px; flex-wrap: wrap; }
    .filters button { border: 1px solid var(--line); background: #fff; border-radius: 999px; padding: 8px 14px; cursor: pointer; font-size: 13.5px; }
    .filters button.on { background: var(--green-700); color: #fff; border-color: var(--green-700); }
    .empty { padding: 34px; text-align: center; display: grid; gap: 4px; justify-items: center; }
    .empty span { font-size: 34px; color: var(--gold-500); line-height: 1; }
    .empty p { color: var(--muted); font-size: 14px; }
    .list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; align-items: start; }
    .rev { padding: 18px; display: grid; gap: 11px; border-top: 4px solid var(--gold-500); }
    .rev[data-s=APPROVED] { border-top-color: var(--ok); }
    .rev[data-s=HIDDEN] { border-top-color: #b9b2a3; background: #fbfaf7; }
    .rev header { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; }
    .rev header > div { display: grid; gap: 5px; }
    .oil { font-family: var(--serif); font-size: 17px; color: var(--green-800); }
    .st { flex: none; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: var(--gold-100); color: #7a5a14; }
    [data-s=APPROVED] .st { background: var(--green-100); color: var(--ok); }
    [data-s=HIDDEN] .st { background: #ece8de; color: var(--muted); }
    .say { white-space: pre-line; overflow-wrap: anywhere; line-height: 1.6; }
    .say.none { color: var(--muted); font-style: italic; }
    .pics { display: flex; gap: 12px; flex-wrap: wrap; }
    .pics > div { position: relative; }
    .pics button { position: absolute; top: -7px; right: -7px; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; background: var(--red); color: #fff; font-size: 12px; cursor: pointer; padding: 0; }
    .by { color: var(--muted); font-size: 13px; overflow-wrap: anywhere; }
    .said { background: var(--cream); border-left: 3px solid var(--gold-500); padding: 9px 12px; border-radius: 4px 10px 10px 4px; font-size: 14px; white-space: pre-line; overflow-wrap: anywhere; }
    .reply { display: grid; gap: 8px; }
    .reply div { display: flex; gap: 8px; justify-content: flex-end; }
    .btn { height: 40px; font-size: 14px; }
    footer { display: flex; gap: 8px; flex-wrap: wrap; }
    @media (max-width: 1000px) { .switches { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 760px) { .list { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class ReviewsPanelComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  /** Something changed, so the "waiting" count on the tab should be read again. */
  changed = output<void>();

  reviews = signal<AdminReview[]>([]);
  options = signal<ShopOptions | null>(null);
  loaded = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);
  filter = signal<ReviewStatus | 'ALL'>('PENDING');
  replying = signal<number | null>(null);
  text = '';

  readonly statusName: Record<ReviewStatus, string> = { PENDING: 'Waiting', APPROVED: 'On the shop', HIDDEN: 'Hidden' };
  readonly filters: { key: ReviewStatus | 'ALL'; label: string }[] = [
    { key: 'PENDING', label: 'Waiting' }, { key: 'APPROVED', label: 'On the shop' }, { key: 'HIDDEN', label: 'Hidden' }, { key: 'ALL', label: 'All' },
  ];
  readonly switches: { key: Switch; icon: string; title: string; on: string; off: string; ready?: 'whatsappReady' | 'smsReady'; setup?: string }[] = [
    { key: 'reviewPhotos', icon: '📷', title: 'Customer photos', on: 'Customers can add up to 3 photos, and approved photos show on the shop.', off: 'Reviews are stars and a message only. Photos already sent are kept, but not shown.' },
    { key: 'reviewWhatsapp', icon: '💬', title: 'WhatsApp review request', on: 'Sent once, when an order is marked Delivered.', off: 'No WhatsApp message is sent.', ready: 'whatsappReady', setup: 'a WhatsApp Business API account and an approved template.' },
    { key: 'reviewSms', icon: '✉️', title: 'SMS review request', on: 'Sent once, when an order is marked Delivered.', off: 'No SMS is sent.', ready: 'smsReady', setup: 'an MSG91 account and a DLT-approved template.' },
  ];

  visible = computed(() => this.reviews().filter(r => this.filter() === 'ALL' || r.status === this.filter()));
  count(f: ReviewStatus | 'ALL') { return this.reviews().filter(r => f === 'ALL' || r.status === f).length; }

  ngOnInit() {
    this.api.adminReviews().subscribe({ next: r => { this.reviews.set(r); this.loaded.set(true); }, error: e => this.error.set(errorMessage(e)) });
    if (this.auth.isSuper()) this.api.shopOptions().subscribe({ next: o => this.options.set(o), error: e => this.error.set(errorMessage(e)) });
  }

  flip(key: Switch) {
    const now = this.options();
    if (now) this.save(this.api.changeShopOptions({ [key]: !now[key] }), o => this.options.set(o));
  }

  change(r: AdminReview, body: { status?: ReviewStatus; reply?: string }) {
    this.save(this.api.moderateReview(r.id, body), u => { this.put(u); this.replying.set(null); });
  }

  startReply(r: AdminReview) { this.text = r.reply ?? ''; this.replying.set(r.id); }

  removePhoto(r: AdminReview, photoId: string) {
    if (confirm('Delete this photo for good? The rest of the review stays.')) this.save(this.api.deleteReviewPhoto(r.id, photoId), u => this.put(u));
  }

  private put(u: AdminReview) {
    this.reviews.update(l => l.map(x => x.id === u.id ? u : x));
    this.changed.emit();
  }

  private save<T>(call: import('rxjs').Observable<T>, done: (v: T) => void) {
    this.saving.set(true);
    this.error.set(null);
    call.subscribe({ next: v => { done(v); this.saving.set(false); }, error: e => { this.error.set(errorMessage(e)); this.saving.set(false); } });
  }
}
