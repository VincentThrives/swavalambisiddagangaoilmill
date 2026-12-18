import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../core/api.service';
import { SHOP, waLink } from '../core/models';
import { I18nService } from '../core/i18n.service';

/** Enquiry types are sent to the mill in English; only the visible option text is translated. */
const KINDS = ['Bulk / wholesale order', 'Hotel or mess supply', 'Retail store / dealership', 'Existing order', 'General question'];

const EN = {
  eyebrow: 'Bulk orders & contact', title: "Let's talk oil.",
  sub: "Hotels, messes, caterers, temples and stores get wholesale pricing and regular weekly supply. Tell us what you need and we'll call you back the same day.",
  callUs: 'Call us', waPrefill: 'Hello, I want a bulk oil price.', quickReplies: 'Quick replies', email: 'Email',
  visit: 'Visit the mill', address: SHOP.address,
  thanks: (n: string) => `Thanks, ${n}!`, gotIt: (p: string) => `We've got your message and will call you on ${p} soon.`,
  sendAnother: 'Send another', formTitle: 'Send an enquiry', yourName: 'Your name *', mobile: 'Mobile number *',
  about: "I'm enquiring about", kinds: KINDS, message: 'Message *', messagePh: 'e.g. 10 cans of groundnut oil (15L) every month',
  sending: 'Sending…', send: 'Send enquiry', err: 'Please fill in your name, mobile and message.',
};
const KN: typeof EN = {
  eyebrow: 'ಬಲ್ಕ್ ಆರ್ಡರ್ ಮತ್ತು ಸಂಪರ್ಕ', title: 'ಎಣ್ಣೆಯ ಬಗ್ಗೆ ಮಾತನಾಡೋಣ.',
  sub: 'ಹೋಟೆಲ್, ಮೆಸ್, ಕ್ಯಾಟರರ್, ದೇವಸ್ಥಾನ ಮತ್ತು ಅಂಗಡಿಗಳಿಗೆ ಸಗಟು ದರ ಮತ್ತು ಪ್ರತಿ ವಾರ ನಿಯಮಿತ ಪೂರೈಕೆ. ನಿಮಗೆ ಏನು ಬೇಕು ಎಂದು ತಿಳಿಸಿ, ಅದೇ ದಿನ ನಾವು ನಿಮಗೆ ಕರೆ ಮಾಡುತ್ತೇವೆ.',
  callUs: 'ಕರೆ ಮಾಡಿ', waPrefill: 'ನಮಸ್ಕಾರ, ನನಗೆ ಬಲ್ಕ್ ಎಣ್ಣೆಯ ದರ ಬೇಕು.', quickReplies: 'ತ್ವರಿತ ಉತ್ತರ', email: 'ಇಮೇಲ್',
  visit: 'ಗಾಣಕ್ಕೆ ಭೇಟಿ ನೀಡಿ', address: 'ಸ್ಮಾಲ್ ಸಿಟಿ ಕ್ಲಬ್ ರಸ್ತೆ ಹತ್ತಿರ, ಶಿರಾ ಗೇಟ್, ಟೂಡಾ ಲೇಔಟ್, ತುಮಕೂರು, ಕರ್ನಾಟಕ 572106',
  thanks: (n: string) => `ಧನ್ಯವಾದಗಳು, ${n}!`, gotIt: (p: string) => `ನಿಮ್ಮ ಸಂದೇಶ ನಮಗೆ ತಲುಪಿದೆ. ಶೀಘ್ರದಲ್ಲೇ ${p} ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡುತ್ತೇವೆ.`,
  sendAnother: 'ಇನ್ನೊಂದು ಕಳುಹಿಸಿ', formTitle: 'ವಿಚಾರಣೆ ಕಳುಹಿಸಿ', yourName: 'ನಿಮ್ಮ ಹೆಸರು *', mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ *',
  about: 'ನನ್ನ ವಿಚಾರಣೆ ಇದರ ಬಗ್ಗೆ',
  kinds: ['ಬಲ್ಕ್ / ಸಗಟು ಆರ್ಡರ್', 'ಹೋಟೆಲ್ ಅಥವಾ ಮೆಸ್‌ಗೆ ಪೂರೈಕೆ', 'ಚಿಲ್ಲರೆ ಅಂಗಡಿ / ಡೀಲರ್‌ಶಿಪ್', 'ಈಗಾಗಲೇ ಮಾಡಿದ ಆರ್ಡರ್', 'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆ'],
  message: 'ಸಂದೇಶ *', messagePh: 'ಉದಾ: ಪ್ರತಿ ತಿಂಗಳು 10 ಡಬ್ಬ ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ (15L)',
  sending: 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…', send: 'ವಿಚಾರಣೆ ಕಳುಹಿಸಿ', err: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಸಂದೇಶ ನಮೂದಿಸಿ.',
};

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [FormsModule],
  template: `
    @let t = tx();
    <div class="wrap page">
      <div class="grid">
        <div>
          <span class="eyebrow">{{ t.eyebrow }}</span>
          <h1>{{ t.title }}</h1>
          <p class="sub">{{ t.sub }}</p>

          <div class="tiles">
            <a class="tile" [href]="'tel:' + shop.phone"><span>📞</span><div><b>{{ t.callUs }}</b><small>{{ shop.phone }}</small></div></a>
            <a class="tile" [href]="wa(t.waPrefill)" target="_blank" rel="noopener"><span>💬</span><div><b>WhatsApp</b><small>{{ t.quickReplies }}</small></div></a>
            <a class="tile" [href]="'mailto:' + shop.email"><span>✉️</span><div><b>{{ t.email }}</b><small>{{ shop.email }}</small></div></a>
            <a class="tile" [href]="shop.mapsUrl" target="_blank" rel="noopener"><span>📍</span><div><b>{{ t.visit }}</b><small>{{ t.address }}</small></div></a>
          </div>
        </div>

        <form class="card form" (ngSubmit)="send()">
          @if (sent()) {
            <div class="done">
              <div class="tick">✓</div>
              <h2>{{ t.thanks(name.split(' ')[0]) }}</h2>
              <p>{{ t.gotIt(phone) }}</p>
              <button type="button" class="btn btn-ghost" (click)="reset()">{{ t.sendAnother }}</button>
            </div>
          } @else {
            <h2>{{ t.formTitle }}</h2>
            <div class="field"><label for="n">{{ t.yourName }}</label><input id="n" class="input" name="n" [(ngModel)]="name" required></div>
            <div class="field"><label for="p">{{ t.mobile }}</label><input id="p" class="input" name="p" [(ngModel)]="phone" inputmode="numeric" maxlength="10" required></div>
            <div class="field">
              <label for="k">{{ t.about }}</label>
              <select id="k" class="input" name="k" [(ngModel)]="kind">
                @for (k of kinds; track k; let i = $index) {
                  <option [value]="k">{{ t.kinds[i] }}</option>
                }
              </select>
            </div>
            <div class="field"><label for="m">{{ t.message }}</label><textarea id="m" class="input" name="m" rows="4" [(ngModel)]="message" [placeholder]="t.messagePh" required></textarea></div>
            @if (error()) { <div class="alert alert-err">{{ error() }}</div> }
            <button class="btn btn-primary btn-lg btn-block" [disabled]="busy()">{{ busy() ? t.sending : t.send }}</button>
          }
        </form>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 40px 0 60px; }
    .grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: start; }
    h1 { font-size: clamp(34px, 5vw, 50px); color: var(--green-800); margin-top: 10px; }
    .sub { color: #4a463d; margin: 14px 0 24px; font-size: 16.5px; }
    .tiles { display: grid; gap: 10px; }
    .tile { display: flex; gap: 14px; align-items: center; background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; transition: transform .15s, box-shadow .15s; }
    .tile:hover { transform: translateY(-2px); box-shadow: var(--shadow-sm); }
    .tile span { font-size: 24px; width: 46px; height: 46px; display: grid; place-items: center; background: var(--sand); border-radius: 12px; flex: none; }
    .tile small { display: block; color: var(--muted); }
    .form { padding: 26px; display: grid; gap: 14px; }
    .form h2 { font-size: 24px; }
    .done { text-align: center; display: grid; gap: 10px; justify-items: center; padding: 20px 0; }
    .tick { width: 64px; height: 64px; border-radius: 50%; background: var(--ok); color: #fff; font-size: 32px; display: grid; place-items: center; }
    @media (max-width: 860px) { .grid { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class ContactPage {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  shop = SHOP;
  wa = waLink;
  kinds = KINDS;
  name = ''; phone = ''; kind = KINDS[0]; message = '';
  busy = signal(false);
  sent = signal(false);
  error = signal<string | null>(null);

  send() {
    if (!this.name.trim() || !this.phone.trim() || !this.message.trim()) {
      this.error.set(this.tx().err);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.api.enquiry({ name: this.name, phone: this.phone, kind: this.kind, message: this.message }).subscribe({
      next: () => { this.sent.set(true); this.busy.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }

  reset() { this.message = ''; this.sent.set(false); }
}
