import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { OrderStatus, Product } from './models';

export type Lang = 'en' | 'kn';
const KEY = 'sso-lang';

/**
 * Site language. English by default; the visitor's choice is remembered on this device.
 *
 * Each component keeps its own words next to its template:
 *   const EN = { title: 'Choose your oil' };
 *   const KN: typeof EN = { title: 'ನಿಮ್ಮ ಎಣ್ಣೆ ಆಯ್ಕೆಮಾಡಿ' };   // same keys, or it won't compile
 *   tx = inject(I18nService).dict(EN, KN);                   // template: {{ tx().title }}
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(this.initial());
  readonly isKn = computed(() => this.lang() === 'kn');

  constructor() { this.apply(this.lang()); }

  set(l: Lang) {
    this.lang.set(l);
    try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
    this.apply(l);
  }
  toggle() { this.set(this.isKn() ? 'en' : 'kn'); }

  dict<T>(en: T, kn: T): Signal<T> {
    return computed(() => (this.lang() === 'kn' ? kn : en));
  }

  /** Product copy in the current language (falls back to English for anything not translated yet). */
  product(p: Product) {
    const kn = this.isKn() ? PRODUCT_KN[p.slug] : undefined;
    return {
      name: this.isKn() && p.nameKn ? p.nameKn : p.name,
      /** The other-language name shown small under the main one. */
      altName: this.isKn() ? p.name : p.nameKn,
      tagline: kn?.tagline ?? p.tagline,
      description: kn?.description ?? p.description,
      bestFor: kn?.bestFor ?? p.bestFor,
      benefits: kn?.benefits ?? p.benefits,
      badge: p.badge ? (this.isKn() ? BADGE_KN[p.badge] ?? p.badge : p.badge) : null,
    };
  }

  /** Locale for the date pipe: `date: 'd MMM y' : undefined : i18n.locale()`. */
  locale(): string { return this.isKn() ? 'kn' : 'en-US'; }

  /** Order lines store the English product name; show the Kannada one when we know it. */
  itemName(name: string): string {
    return this.isKn() ? ITEM_KN[name.trim().toLowerCase()] ?? name : name;
  }

  status(s: OrderStatus | string): string {
    return (this.isKn() ? STATUS_KN : STATUS_EN)[s] ?? s;
  }

  private initial(): Lang {
    try { return localStorage.getItem(KEY) === 'kn' ? 'kn' : 'en'; } catch { return 'en'; }
  }
  private apply(l: Lang) {
    document.documentElement.lang = l;
  }
}

/** Shorthand for components: `tx = useDict(EN, KN)`. */
export function useDict<T>(en: T, kn: T): Signal<T> {
  return inject(I18nService).dict(en, kn);
}

const STATUS_EN: Record<string, string> = {
  AWAITING_PAYMENT: 'Awaiting payment', PLACED: 'Order placed', CONFIRMED: 'Confirmed', PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};
const STATUS_KN: Record<string, string> = {
  AWAITING_PAYMENT: 'ಪಾವತಿ ಬಾಕಿ ಇದೆ', PLACED: 'ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ', CONFIRMED: 'ದೃಢಪಡಿಸಲಾಗಿದೆ', PACKED: 'ಪ್ಯಾಕ್ ಮಾಡಲಾಗಿದೆ',
  OUT_FOR_DELIVERY: 'ಡೆಲಿವರಿಗೆ ಹೊರಟಿದೆ', DELIVERED: 'ತಲುಪಿಸಲಾಗಿದೆ', CANCELLED: 'ರದ್ದುಗೊಂಡಿದೆ',
};

const ITEM_KN: Record<string, string> = {
  'groundnut oil': 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ', 'sunflower oil': 'ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ', 'gingelly / sesame oil': 'ಎಳ್ಳೆಣ್ಣೆ',
  'safflower oil': 'ಕುಸುಬೆ ಎಣ್ಣೆ', 'coconut oil': 'ತೆಂಗಿನ ಎಣ್ಣೆ', 'mustard oil': 'ಸಾಸಿವೆ ಎಣ್ಣೆ',
};

const BADGE_KN: Record<string, string> = {
  'Best seller': 'ಹೆಚ್ಚು ಮಾರಾಟ', 'Traditional': 'ಸಾಂಪ್ರದಾಯಿಕ', 'Heart friendly': 'ಹೃದಯ ಸ್ನೇಹಿ',
  'New': 'ಹೊಸದು', 'Limited': 'ಸೀಮಿತ',
};

const PRODUCT_KN: Record<string, { tagline: string; description: string; bestFor: string; benefits: string[] }> = {
  'groundnut-oil': {
    tagline: 'ಕರ್ನಾಟಕದ ಅಡುಗೆಮನೆಯ ನಿತ್ಯದ ನಾಯಕ',
    description: 'ಕೈಯಿಂದ ಆರಿಸಿದ ಕಡಲೆಕಾಯಿಯಿಂದ ಮರದ ಗಾಣದಲ್ಲಿ ತೆಗೆದ ಎಣ್ಣೆ. ಕಡಲೆಕಾಯಿಯ ಸುವಾಸನೆ, ಬಂಗಾರದ ಬಣ್ಣ, ಮತ್ತು ಹೆಚ್ಚಿನ ಉರಿ ತಾಳುವ ಶಕ್ತಿ — ಕರಿಯಲು, ಬಜ್ಜಿ ಮತ್ತು ಒಗ್ಗರಣೆಗೆ ಸೂಕ್ತ.',
    bestFor: 'ಕರಿಯಲು, ಒಗ್ಗರಣೆ, ಪಲ್ಯ, ಚಟ್ನಿ',
    benefits: ['ವಿಟಮಿನ್ E ಸಮೃದ್ಧ', 'ಹೆಚ್ಚಿನ ಉರಿ ತಾಳುತ್ತದೆ', 'ನೈಸರ್ಗಿಕ ಕಡಲೆಕಾಯಿ ಸುವಾಸನೆ'],
  },
  'sunflower-oil': {
    tagline: 'ಹಗುರ, ಶುದ್ಧ ಮತ್ತು ರುಚಿಗೆ ಸೌಮ್ಯ',
    description: 'ಹಗುರವಾದ ಮತ್ತು ಸೌಮ್ಯ ರುಚಿಯ ಕೋಲ್ಡ್ ಪ್ರೆಸ್ಡ್ ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ. ಹೆಚ್ಚು ವಾಸನೆ ಇಲ್ಲದ ಎಣ್ಣೆ ಇಷ್ಟಪಡುವ ಕುಟುಂಬಗಳಿಗೆ ಎಲ್ಲ ಅಡುಗೆಗೂ ಸೂಕ್ತ.',
    bestFor: 'ದಿನನಿತ್ಯದ ಅಡುಗೆ, ಬೇಕಿಂಗ್, ಸಲಾಡ್',
    benefits: ['ಹಗುರ', 'ಸೌಮ್ಯ ರುಚಿ', 'ವಿಟಮಿನ್ E ಇದೆ'],
  },
  'gingelly-sesame-oil': {
    tagline: 'ಪೂಜೆ, ದೀಪ ಮತ್ತು ಎಣ್ಣೆ ಸ್ನಾನದ ಎಣ್ಣೆ',
    description: 'ಶುದ್ಧ ಎಳ್ಳಿನಿಂದ ನಿಧಾನವಾಗಿ ತೆಗೆದ ಎಣ್ಣೆ. ಉಪ್ಪಿನಕಾಯಿ ಮತ್ತು ಪುಡಿಗಳಿಗೆ ಗಾಢ ಸುವಾಸನೆ; ದೀಪ ಮತ್ತು ಅಭ್ಯಂಗ ಸ್ನಾನಕ್ಕೆ ಸಾಂಪ್ರದಾಯಿಕ ಆಯ್ಕೆ.',
    bestFor: 'ಉಪ್ಪಿನಕಾಯಿ, ಪುಡಿ, ದೀಪ, ಎಣ್ಣೆ ಸ್ನಾನ',
    benefits: ['ಆಂಟಿಆಕ್ಸಿಡೆಂಟ್ ಸಮೃದ್ಧ', 'ಸಹಜವಾಗಿ ಹೆಚ್ಚು ಕಾಲ ಕೆಡುವುದಿಲ್ಲ', 'ಆಯುರ್ವೇದದ ಮೆಚ್ಚಿನ ಎಣ್ಣೆ'],
  },
  'safflower-oil': {
    tagline: 'ಕುಸುಬೆ ಎಣ್ಣೆ, ಉತ್ತರ ಕರ್ನಾಟಕದ ಪ್ರಿಯ ಎಣ್ಣೆ',
    description: 'ಬಣ್ಣ ಮತ್ತು ರುಚಿಯಲ್ಲಿ ಹಗುರವಾದ ಕೋಲ್ಡ್ ಪ್ರೆಸ್ಡ್ ಕುಸುಬೆ ಎಣ್ಣೆ. ಹೃದಯದ ಕಾಳಜಿಯ ಅಡುಗೆಗೆ ಮತ್ತು ದಿನನಿತ್ಯದ ರೊಟ್ಟಿ, ಪಲ್ಯಗಳಿಗೆ ಮೆಚ್ಚಿನದು.',
    bestFor: 'ರೊಟ್ಟಿ, ಪಲ್ಯ, ಹೃದಯ ಕಾಳಜಿಯ ಅಡುಗೆ',
    benefits: ['ಕಡಿಮೆ ಸ್ಯಾಚುರೇಟೆಡ್ ಕೊಬ್ಬು', 'ಹಗುರ ಮತ್ತು ಶುದ್ಧ', 'ಅನ್‌ಸ್ಯಾಚುರೇಟೆಡ್ ಕೊಬ್ಬು ಸಮೃದ್ಧ'],
  },
  'coconut-oil': {
    tagline: 'ಅಡುಗೆ, ಕೂದಲು ಮತ್ತು ಚರ್ಮಕ್ಕೆ ಶುದ್ಧ ಕೊಬ್ಬರಿ ಎಣ್ಣೆ',
    description: 'ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಿದ ಕೊಬ್ಬರಿಯಿಂದ ತೆಗೆದ ಎಣ್ಣೆ. ಕರಾವಳಿ ಅಡುಗೆಗೆ ಶುದ್ಧ ತೆಂಗಿನ ಸುವಾಸನೆ; ಕೂದಲು ಮತ್ತು ಚರ್ಮದ ಆರೈಕೆಗೂ ಬಳಸುವಷ್ಟು ಶುದ್ಧ.',
    bestFor: 'ಕರಾವಳಿ ಅಡುಗೆ, ಸಿಹಿತಿಂಡಿ, ಕೂದಲು ಮತ್ತು ಚರ್ಮ',
    benefits: ['ನೈಸರ್ಗಿಕ MCT', 'ಕೂದಲು ಮತ್ತು ಚರ್ಮದ ಆರೈಕೆ', 'ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಿದ ಕೊಬ್ಬರಿ'],
  },
  'mustard-oil': {
    tagline: 'ಘಾಟು, ಗಾಢ ರುಚಿಯ ವಿಶಿಷ್ಟ ಎಣ್ಣೆ',
    description: 'ಕಚ್ಚಿ ಘಾನಿ ಶೈಲಿಯ ಸಾಸಿವೆ ಎಣ್ಣೆ, ತನ್ನ ವಿಶಿಷ್ಟ ಘಾಟಿನೊಂದಿಗೆ. ಉಪ್ಪಿನಕಾಯಿ, ಮ್ಯಾರಿನೇಡ್ ಮತ್ತು ಉತ್ತರ ಭಾರತದ ಅಡುಗೆಗೆ ಸೂಕ್ತ.',
    bestFor: 'ಉಪ್ಪಿನಕಾಯಿ, ಮ್ಯಾರಿನೇಡ್, ಉತ್ತರ ಭಾರತದ ಅಡುಗೆ',
    benefits: ['ವಿಶಿಷ್ಟ ಘಾಟು', 'ಒಮೆಗಾ-3 ಸಮೃದ್ಧ', 'ಉಪ್ಪಿನಕಾಯಿಗೆ ನೈಸರ್ಗಿಕ ಸಂರಕ್ಷಕ'],
  },
};
