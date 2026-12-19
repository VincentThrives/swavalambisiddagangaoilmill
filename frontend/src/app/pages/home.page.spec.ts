import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home.page';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { catalogue, clearStorage } from '../../testing/fixtures';

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let el: HTMLElement;
  let ctrl: HttpTestingController;

  beforeEach(async () => {
    clearStorage();
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    ctrl = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });
  afterEach(() => { ctrl.expectOne('/api/reviews/ratings').flush([]); ctrl.verify(); clearStorage(); });

  function loadOils() {
    ctrl.expectOne('/api/products').flush(catalogue());
    fixture.detectChanges();
  }
  const usesButtons = () => [...el.querySelectorAll<HTMLButtonElement>('.uses button')];
  const finderNames = () => [...el.querySelectorAll('.mcard h3')].map(h => h.textContent!.trim());

  it('shows loading cards first, then every oil (the oils are the first thing on the page)', () => {
    expect(el.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
    loadOils();
    expect(el.querySelectorAll('app-product-card').length).toBe(6);
    // The shop section comes straight after the short hero, before any story or FAQ.
    const sections = [...el.querySelectorAll('section')].map(s => s.id || s.className.split(' ')[0]);
    expect(sections.indexOf('oils')).toBe(1);
  });

  it('shows a retry message if the oils cannot be loaded', () => {
    ctrl.expectOne('/api/products').flush({ message: 'down' }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(el.querySelector('.alert-err')).not.toBeNull();
  });

  it('has no extra buttons or view switch above the oils (removed on request)', () => {
    loadOils();
    expect(el.querySelector('.hero-cta')).toBeNull();
    expect(el.querySelector('.view-toggle')).toBeNull();
    expect(el.querySelector('.shop-head')).toBeNull();
  });

  describe('oil finder', () => {
    it('recommends groundnut oil for deep frying by default', () => {
      loadOils();
      expect(finderNames()).toContain('Groundnut Oil');
    });

    it('shows sesame and mustard for pickles', () => {
      loadOils();
      usesButtons()[2].click();
      fixture.detectChanges();
      expect(finderNames()).toEqual(['Gingelly / Sesame Oil', 'Mustard Oil']);
    });

    it('"Add" puts the oil in the cart', () => {
      loadOils();
      el.querySelector<HTMLButtonElement>('.mcard .btn')!.click();
      expect(TestBed.inject(CartService).count()).toBe(1);
    });

    it('keeps the chosen use when the language changes', () => {
      loadOils();
      usesButtons()[2].click();
      fixture.detectChanges();
      TestBed.inject(I18nService).set('kn');
      fixture.detectChanges();
      expect(usesButtons()[2].classList).toContain('on');
      expect(finderNames()).toEqual(['ಎಳ್ಳೆಣ್ಣೆ', 'ಸಾಸಿವೆ ಎಣ್ಣೆ']);
    });
  });

  it('renders the whole page in Kannada, including "Our story"', () => {
    TestBed.inject(I18nService).set('kn');
    loadOils();
    fixture.detectChanges();
    const story = el.querySelector('#story')!.textContent!;
    expect(story).toMatch(/[ಀ-೿]/);
    expect(story).not.toContain('Traditional pressing');
    expect(el.querySelector('h1')!.textContent).toMatch(/[ಀ-೿]/);

    // No sentence-length English left anywhere on the page (review quotes are customers' own words).
    const leftovers: string[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const s = walker.currentNode.textContent!.trim();
      const parent = walker.currentNode.parentElement!;
      if (parent.closest('blockquote, figcaption, svg')) continue;
      if (/[A-Za-z]{3,}(\s+[A-Za-z]{3,}){3,}/.test(s) && !/[ಀ-೿]/.test(s)) leftovers.push(s);
    }
    expect(leftovers).withContext(leftovers.join('\n')).toEqual([]);
  });
});
