import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { CdnPipe } from '../core/cdn.pipe';
import { I18nService } from '../core/i18n.service';
import { Order, Reviewable } from '../core/models';
import { OilArtPipe } from '../core/oil-art';
import { shrinkPhoto } from '../core/photo';
import { StarsComponent } from './stars.component';

const EN = {
  title: 'How was your oil?', sub: 'Your honest review helps other families choose.',
  rate: 'Rate this oil', close: 'Close', starsLabel: 'Your rating',
  words: ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'], star: (n: number) => `${n} of 5 stars`, tap: 'Tap a star',
  comment: 'Your review (optional)', commentPh: 'How is the aroma, the taste, the packing?',
  photos: 'Add photos (optional, up to 3)', addPhoto: 'Add photo', removePhoto: 'Remove photo', badPhoto: 'This file could not be opened as a photo. Please choose another one.',
  privacy: 'Only your first name and town are shown with your review.',
  send: 'Send review', sending: 'Sending…', pickStars: 'Please tap a star to give your rating.',
  waiting: 'Thank you! Your review will appear on the shop once the mill has checked it.', live: 'Thank you! Your review is on the shop.', received: 'Thank you for your review.',
};
const KN: typeof EN = {
  title: 'ನಿಮ್ಮ ಎಣ್ಣೆ ಹೇಗಿತ್ತು?', sub: 'ನಿಮ್ಮ ಪ್ರಾಮಾಣಿಕ ವಿಮರ್ಶೆ ಇತರ ಕುಟುಂಬಗಳಿಗೆ ಆಯ್ಕೆ ಮಾಡಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
  rate: 'ರೇಟಿಂಗ್ ನೀಡಿ', close: 'ಮುಚ್ಚಿ', starsLabel: 'ನಿಮ್ಮ ರೇಟಿಂಗ್',
  words: ['ಚೆನ್ನಾಗಿಲ್ಲ', 'ಪರವಾಗಿಲ್ಲ', 'ಚೆನ್ನಾಗಿದೆ', 'ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ', 'ಅತ್ಯುತ್ತಮ'], star: n => `5 ರಲ್ಲಿ ${n} ನಕ್ಷತ್ರ`, tap: 'ನಕ್ಷತ್ರ ಒತ್ತಿ',
  comment: 'ನಿಮ್ಮ ವಿಮರ್ಶೆ (ಐಚ್ಛಿಕ)', commentPh: 'ಸುವಾಸನೆ, ರುಚಿ, ಪ್ಯಾಕಿಂಗ್ ಹೇಗಿದೆ?',
  photos: 'ಫೋಟೋ ಸೇರಿಸಿ (ಐಚ್ಛಿಕ, ಗರಿಷ್ಠ 3)', addPhoto: 'ಫೋಟೋ ಸೇರಿಸಿ', removePhoto: 'ಫೋಟೋ ತೆಗೆದುಹಾಕಿ', badPhoto: 'ಈ ಫೈಲ್ ಅನ್ನು ಫೋಟೋ ಆಗಿ ತೆರೆಯಲಾಗಲಿಲ್ಲ. ಬೇರೆ ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ.',
  privacy: 'ವಿಮರ್ಶೆಯೊಂದಿಗೆ ನಿಮ್ಮ ಮೊದಲ ಹೆಸರು ಮತ್ತು ಊರು ಮಾತ್ರ ಕಾಣುತ್ತದೆ.',
  send: 'ವಿಮರ್ಶೆ ಕಳುಹಿಸಿ', sending: 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…', pickStars: 'ರೇಟಿಂಗ್ ನೀಡಲು ದಯವಿಟ್ಟು ನಕ್ಷತ್ರ ಒತ್ತಿ.',
  waiting: 'ಧನ್ಯವಾದಗಳು! ಗಾಣದವರು ಪರಿಶೀಲಿಸಿದ ನಂತರ ನಿಮ್ಮ ವಿಮರ್ಶೆ ಅಂಗಡಿಯಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.', live: 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ವಿಮರ್ಶೆ ಅಂಗಡಿಯಲ್ಲಿದೆ.', received: 'ನಿಮ್ಮ ವಿಮರ್ಶೆಗೆ ಧನ್ಯವಾದಗಳು.',
};

const MAX_PHOTOS = 3;

/** Shown inside a delivered order: one row per oil, each opening a short review form. */
@Component({
  selector: 'app-order-reviews',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, FormsModule, StarsComponent],
  template: `
    @let t = tx();
    @if (items().length) {
      <section class="rate-box">
        <header><span class="badge" aria-hidden="true">★</span><div><h3>{{ t.title }}</h3><p>{{ t.sub }}</p></div></header>
        @for (it of items(); track it.productId) {
          <div class="item" [class.open]="open() === it.productId">
            <div class="line">
              <img [src]="it.imageUrl | cdn: 60 : (it | oilArt: it.size)" alt="" width="52" height="52">
              <div class="nm">
                <b>{{ i18n.itemName(it.productName) }}</b>
                @if (it.rating) { <app-stars [value]="it.rating" [size]="17" /> }
              </div>
              @if (!it.status) {
                <button type="button" class="btn" [class.btn-gold]="open() !== it.productId" [class.btn-ghost]="open() === it.productId"
                  [attr.aria-expanded]="open() === it.productId" (click)="toggle(it.productId)">{{ open() === it.productId ? t.close : t.rate }}</button>
              }
            </div>

            @if (it.status) {
              <p class="thanks" role="status">✓ {{ it.status === 'PENDING' ? t.waiting : it.status === 'APPROVED' ? t.live : t.received }}</p>
            } @else if (open() === it.productId) {
              <form (ngSubmit)="send(it)">
                <div class="pick">
                  <div class="stars" role="radiogroup" [attr.aria-label]="t.starsLabel" (mouseleave)="hover.set(0)">
                    @for (n of [1, 2, 3, 4, 5]; track n) {
                      <label [class.lit]="n <= (hover() || rating())" (mouseenter)="hover.set(n)">
                        <input type="radio" name="rating" [value]="n" [checked]="rating() === n" (change)="rating.set(n)" [attr.aria-label]="t.star(n)">★
                      </label>
                    }
                  </div>
                  <b class="word" [class.none]="!(hover() || rating())">{{ (hover() || rating()) ? t.words[(hover() || rating()) - 1] : t.tap }}</b>
                </div>

                <div class="field">
                  <label [for]="'c' + it.productId">{{ t.comment }}</label>
                  <textarea [id]="'c' + it.productId" class="input" name="comment" rows="3" maxlength="1000" [(ngModel)]="comment" [placeholder]="t.commentPh"></textarea>
                  @if (comment.length > 800) { <small class="count">{{ comment.length }} / 1000</small> }
                </div>

                @if (photosOn()) {
                  <div class="field">
                    <span class="lbl">{{ t.photos }}</span>
                    <div class="photos">
                      @for (p of photos(); track p) {
                        <div class="ph"><img [src]="p" alt=""><button type="button" (click)="drop(p)" [attr.aria-label]="t.removePhoto">✕</button></div>
                      }
                      @if (photos().length < max) {
                        <label class="ph add">
                          <input type="file" accept="image/*" multiple (change)="addPhotos($event)">
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.500h7L17 8h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z" /></svg>
                          <span>{{ t.addPhoto }}</span>
                        </label>
                      }
                    </div>
                  </div>
                }

                @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }
                <div class="foot">
                  <small>{{ t.privacy }}</small>
                  <button class="btn btn-primary" [disabled]="busy()">{{ busy() ? t.sending : t.send }}</button>
                </div>
              </form>
            }
          </div>
        }
      </section>
    }
  `,
  styles: [`
    .rate-box { border-radius: 18px; padding: 18px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; background: radial-gradient(90% 120% at 100% 0%, rgba(240,205,127,.5), transparent 60%), var(--gold-100); border: 1px solid #eedcae; }
    header { display: flex; gap: 12px; align-items: center; }
    .badge { flex: none; width: 42px; height: 42px; border-radius: 13px; display: grid; place-items: center; font-size: 22px; color: var(--green-900); background: linear-gradient(180deg, var(--gold-300), var(--gold-500)); }
    h3 { font-size: 20px; color: var(--green-800); }
    header p { font-size: 13.5px; color: #6f5a2c; margin-top: 2px; }
    .item { background: #fff; border-radius: 16px; padding: 12px; border: 1px solid #efe3c6; transition: box-shadow .2s; }
    .item.open { box-shadow: var(--shadow-md); }
    .line { display: flex; align-items: center; gap: 12px; }
    .line img { border-radius: 12px; object-fit: cover; flex: none; }
    .nm { flex: 1; min-width: 0; display: grid; gap: 4px; justify-items: start; }
    .line .btn { height: 40px; padding: 0 16px; font-size: 14px; flex: none; }
    .thanks { color: var(--ok); font-weight: 600; font-size: 13.5px; background: var(--green-100); border-radius: 10px; padding: 8px 12px; margin-top: 10px; }
    form { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; padding: 16px 4px 4px; animation: open .25s ease both; }
    @keyframes open { from { opacity: 0; transform: translateY(-6px); } }
    .pick { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 4px; padding: 10px; border-radius: 14px; background: var(--cream); }
    .stars { display: flex; }
    .stars label { font: clamp(32px, 11vw, 42px)/1 Arial, sans-serif; padding: 2px clamp(2px, 1.2vw, 5px); color: #e0d5bd; cursor: pointer; transition: color .12s, transform .12s; position: relative; border-radius: 10px; }
    .stars label.lit { color: var(--gold-500); }
    .stars label:hover { transform: scale(1.12); }
    .stars label:has(:focus-visible) { outline: 3px solid var(--green-600); }
    .stars input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
    .word { color: var(--green-700); font-size: 15px; }
    .word.none { color: var(--muted); font-weight: 500; }
    .lbl { font-size: 13px; font-weight: 600; color: var(--muted); }
    .count { color: var(--muted); text-align: right; }
    .photos { display: flex; flex-wrap: wrap; gap: 10px; }
    .ph { position: relative; width: 92px; height: 92px; border-radius: 14px; }
    .ph img { width: 100%; height: 100%; object-fit: cover; border-radius: 14px; }
    .ph button { position: absolute; top: -7px; right: -7px; width: 28px; height: 28px; border-radius: 50%; border: 2px solid #fff; background: var(--green-900); color: #fff; font-size: 12px; cursor: pointer; display: grid; place-items: center; padding: 0; }
    .ph.add { display: grid; place-content: center; justify-items: center; gap: 4px; text-align: center; border: 2px dashed #cdbd95; background: var(--cream); color: var(--green-700); font-size: 12px; font-weight: 600; cursor: pointer; transition: border-color .15s, background .15s; }
    .ph.add:hover, .ph.add:focus-within { border-color: var(--green-600); background: var(--green-100); }
    .ph.add input { position: absolute; opacity: 0; width: 1px; height: 1px; }
    .ph.add svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; }
    .foot { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
    .foot small { color: var(--muted); font-size: 12.5px; }
    .foot .btn { flex: none; }
    @media (max-width: 560px) {
      .rate-box { padding: 14px 12px; }
      .foot { flex-direction: column; align-items: stretch; }
      .line .btn { padding: 0 12px; font-size: 13px; }
    }
  `],
})
export class OrderReviewsComponent implements OnInit {
  order = input.required<Order>();
  private api = inject(ApiService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  readonly max = MAX_PHOTOS;

  items = signal<Reviewable[]>([]);
  photosOn = signal(false);
  open = signal<number | null>(null);
  rating = signal(0);
  hover = signal(0);
  comment = '';
  photos = signal<string[]>([]);
  busy = signal(false);
  error = signal<string | null>(null);

  ngOnInit() {
    const o = this.order();
    this.api.orderReviews(o.orderNo, o.phone).subscribe({
      next: list => {
        this.items.set(list);
        if (list.some(i => !i.status)) this.api.settings().subscribe({ next: s => this.photosOn.set(!!s.reviewPhotos), error: () => {} });
      },
      error: () => { /* the order itself is still shown */ },
    });
  }

  toggle(productId: number) {
    this.open.set(this.open() === productId ? null : productId);
    this.rating.set(0);
    this.hover.set(0);
    this.comment = '';
    this.photos.set([]);
    this.error.set(null);
  }

  async addPhotos(e: Event) {
    const box = e.target as HTMLInputElement;
    const files = Array.from(box.files ?? []).slice(0, MAX_PHOTOS - this.photos().length);
    box.value = ''; // so the same photo can be picked again after removing it
    this.error.set(null);
    for (const f of files) {
      try {
        const p = await shrinkPhoto(f);
        this.photos.update(l => l.includes(p) || l.length >= MAX_PHOTOS ? l : [...l, p]);
      } catch {
        this.error.set(this.tx().badPhoto);
      }
    }
  }

  drop(p: string) { this.photos.update(l => l.filter(x => x !== p)); }

  send(it: Reviewable) {
    if (this.busy()) return;
    if (!this.rating()) { this.error.set(this.tx().pickStars); return; }
    this.busy.set(true);
    this.error.set(null);
    const o = this.order();
    this.api.addReview(o.orderNo, {
      phone: o.phone, productId: it.productId, rating: this.rating(), comment: this.comment.trim(), photos: this.photosOn() ? this.photos() : [],
    }).subscribe({
      next: done => {
        this.items.update(l => l.map(x => x.productId === done.productId ? done : x));
        this.open.set(null);
        this.busy.set(false);
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
