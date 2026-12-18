import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';
import { clearStorage, product } from '../../testing/fixtures';

describe('I18nService', () => {
  beforeEach(() => clearStorage());
  afterEach(() => clearStorage());

  const make = () => TestBed.inject(I18nService);

  it('defaults to English for a first-time visitor', () => {
    const i18n = make();
    expect(i18n.lang()).toBe('en');
    expect(i18n.isKn()).toBeFalse();
    expect(document.documentElement.lang).toBe('en');
  });

  it('remembers Kannada on this device and sets <html lang>', () => {
    make().set('kn');
    expect(localStorage.getItem('sso-lang')).toBe('kn');
    expect(document.documentElement.lang).toBe('kn');

    TestBed.resetTestingModule();
    expect(make().lang()).toBe('kn'); // a new visit starts in Kannada
  });

  it('ignores a garbage stored value and falls back to English', () => {
    localStorage.setItem('sso-lang', 'fr');
    expect(make().lang()).toBe('en');
  });

  it('toggle() flips between the two languages', () => {
    const i18n = make();
    i18n.toggle();
    expect(i18n.lang()).toBe('kn');
    i18n.toggle();
    expect(i18n.lang()).toBe('en');
  });

  it('dict() follows the language switch', () => {
    const i18n = make();
    const tx = i18n.dict({ hi: 'Hello' }, { hi: 'ನಮಸ್ಕಾರ' });
    expect(tx().hi).toBe('Hello');
    i18n.set('kn');
    expect(tx().hi).toBe('ನಮಸ್ಕಾರ');
  });

  describe('product()', () => {
    it('returns the English copy in English, with the Kannada name as the second name', () => {
      const pt = make().product(product());
      expect(pt.name).toBe('Groundnut Oil');
      expect(pt.altName).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
      expect(pt.bestFor).toBe('Deep frying, tadka, palya, chutneys');
      expect(pt.badge).toBe('Best seller');
    });

    it('returns Kannada name, copy and badge in Kannada', () => {
      const i18n = make();
      i18n.set('kn');
      const pt = i18n.product(product());
      expect(pt.name).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
      expect(pt.altName).toBe('Groundnut Oil');
      expect(pt.bestFor).toContain('ಒಗ್ಗರಣೆ');
      expect(pt.tagline).toMatch(/[ಀ-೿]/);
      expect(pt.benefits.length).toBeGreaterThan(0);
      expect(pt.benefits.every(b => /[ಀ-೿]/.test(b))).toBeTrue();
      expect(pt.badge).toBe('ಹೆಚ್ಚು ಮಾರಾಟ');
    });

    it('falls back to English for an oil added later without a translation', () => {
      const i18n = make();
      i18n.set('kn');
      const pt = i18n.product(product({ slug: 'new-oil', name: 'Almond Oil', nameKn: null, tagline: 'New', badge: 'Seasonal' }));
      expect(pt.name).toBe('Almond Oil');
      expect(pt.tagline).toBe('New');
      expect(pt.badge).toBe('Seasonal');
    });

    it('has Kannada copy for every oil the mill sells', () => {
      const i18n = make();
      i18n.set('kn');
      for (const slug of ['groundnut-oil', 'sunflower-oil', 'gingelly-sesame-oil', 'safflower-oil', 'coconut-oil', 'mustard-oil']) {
        const pt = i18n.product(product({ slug, description: 'EN', tagline: 'EN', bestFor: 'EN' }));
        expect([pt.description, pt.tagline, pt.bestFor]).withContext(slug).not.toContain('EN');
      }
    });
  });

  it('localises order statuses, keeping unknown ones as they are', () => {
    const i18n = make();
    expect(i18n.status('OUT_FOR_DELIVERY')).toBe('Out for delivery');
    i18n.set('kn');
    expect(i18n.status('OUT_FOR_DELIVERY')).toBe('ಡೆಲಿವರಿಗೆ ಹೊರಟಿದೆ');
    expect(i18n.status('SOMETHING_NEW')).toBe('SOMETHING_NEW');
  });

  it('translates order line names case-insensitively and leaves unknown names alone', () => {
    const i18n = make();
    expect(i18n.itemName('Groundnut Oil')).toBe('Groundnut Oil');
    i18n.set('kn');
    expect(i18n.itemName('groundnut oil ')).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
    expect(i18n.itemName('Gingelly / Sesame Oil')).toBe('ಎಳ್ಳೆಣ್ಣೆ');
    expect(i18n.itemName('Gift box')).toBe('Gift box');
  });

  it('gives the date pipe the matching locale', () => {
    const i18n = make();
    expect(i18n.locale()).toBe('en-US');
    i18n.set('kn');
    expect(i18n.locale()).toBe('kn');
  });
});
