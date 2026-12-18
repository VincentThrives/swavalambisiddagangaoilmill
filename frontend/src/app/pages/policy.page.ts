import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KN_POLICY_NOTE, LAST_UPDATED, LAST_UPDATED_KN, POLICIES, POLICIES_KN, POLICY_ALIASES } from '../core/policies';
import { I18nService } from '../core/i18n.service';

const EN = {
  policies: 'Policies', contact: 'Contact us', lastUpdated: 'Last updated:', updated: LAST_UPDATED, note: '',
  notFound: 'Page not found', pick: 'Please pick a policy from the list.', brand: 'Swavalambi Siddaganga Oil Mill',
};
const KN: typeof EN = {
  policies: 'ನೀತಿಗಳು', contact: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ', lastUpdated: 'ಕೊನೆಯ ಪರಿಷ್ಕರಣೆ:', updated: LAST_UPDATED_KN, note: KN_POLICY_NOTE,
  notFound: 'ಪುಟ ಸಿಗಲಿಲ್ಲ', pick: 'ದಯವಿಟ್ಟು ಪಟ್ಟಿಯಿಂದ ಒಂದು ನೀತಿಯನ್ನು ಆರಿಸಿ.', brand: 'ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ',
};

@Component({
  selector: 'app-policy',
  standalone: true,
  imports: [RouterLink],
  template: `
    @let t = tx();
    <div class="wrap page">
      <aside class="side">
        <span class="eyebrow">{{ t.policies }}</span>
        <nav>
          @for (p of all(); track p.slug) {
            <a [routerLink]="['/legal', p.slug]" [class.on]="p.slug === policy()?.slug">{{ p.title }}</a>
          }
          <a routerLink="/contact">{{ t.contact }}</a>
        </nav>
      </aside>

      @if (policy(); as p) {
        <article class="doc reveal">
          <h1>{{ p.title }}</h1>
          <p class="meta">{{ t.lastUpdated }} {{ t.updated }}</p>
          @if (t.note) { <p class="note">{{ t.note }}</p> }
          <p class="intro">{{ p.intro }}</p>
          @for (s of p.sections; track s.h; let i = $index) {
            <section>
              <h2><span>{{ i + 1 }}</span>{{ s.h }}</h2>
              @for (para of s.p; track $index) { <p>{{ para }}</p> }
            </section>
          }
        </article>
      } @else {
        <article class="doc">
          <h1>{{ t.notFound }}</h1>
          <p class="intro">{{ t.pick }}</p>
        </article>
      }
    </div>
  `,
  styles: [`
    .page { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 44px; padding: 40px 0 60px; align-items: start; }
    .page > * { min-width: 0; }
    .side { position: sticky; top: 96px; }
    .side nav { display: grid; gap: 4px; margin-top: 14px; }
    .side a { padding: 10px 14px; border-radius: 12px; font-weight: 500; color: #4a463d; }
    .side a:hover { background: var(--sand); }
    .side a.on { background: var(--green-700); color: #fff; }
    .doc { background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 40px 44px; max-width: 820px; }
    h1 { font-size: clamp(30px, 4vw, 42px); color: var(--green-800); }
    .meta { color: var(--muted); font-size: 13.5px; margin-top: 8px; }
    .note { margin-top: 14px; padding: 10px 14px; border-radius: 12px; background: var(--gold-100); color: #5a4a1e; font-size: 14px; }
    .intro { font-size: 17px; color: #3c392f; margin: 18px 0 8px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
    section { margin-top: 26px; }
    h2 { font-size: 21px; display: flex; align-items: center; gap: 10px; margin-bottom: 10px; color: var(--green-800); }
    h2 span { flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--gold-100); color: var(--gold-600); font: 700 13px var(--sans); display: grid; place-items: center; }
    section p { color: #4a463d; margin: 8px 0 0 38px; line-height: 1.65; }
    @media (max-width: 860px) {
      .page { grid-template-columns: minmax(0, 1fr); gap: 20px; padding-top: 24px; }
      .side { position: static; }
      .side nav { display: flex; overflow-x: auto; gap: 6px; padding-bottom: 4px; }
      .side a { white-space: nowrap; background: #fff; border: 1px solid var(--line); }
      .doc { padding: 26px 20px; border-radius: 18px; }
      section p { margin-left: 0; }
    }
  `],
})
export class PolicyPage {
  page = input.required<string>();
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  all = computed(() => (this.i18n.isKn() ? POLICIES_KN : POLICIES));

  policy = computed(() => {
    const slug = POLICY_ALIASES[this.page()] ?? this.page();
    return this.all().find(p => p.slug === slug) ?? null;
  });

  constructor() {
    effect(() => {
      const p = this.policy();
      const t = this.tx();
      document.title = `${p ? p.title : t.policies} | ${t.brand}`;
    });
  }
}
