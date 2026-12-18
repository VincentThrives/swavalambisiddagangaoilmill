import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { I18nService } from './core/i18n.service';
import { clearStorage } from '../testing/fixtures';

describe('AppComponent (site header and footer)', () => {
  let fixture: ComponentFixture<AppComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    clearStorage();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });
  afterEach(() => clearStorage());

  const langButtons = () => [...el.querySelectorAll<HTMLButtonElement>('.top .lang button')];

  it('opens in English with EN selected', () => {
    expect(el.querySelector('.links')!.textContent).toContain('Shop oils');
    expect(langButtons()[0].classList).toContain('on');
  });

  it('header switch changes the site to Kannada and back', () => {
    langButtons()[1].click();
    fixture.detectChanges();
    expect(TestBed.inject(I18nService).lang()).toBe('kn');
    expect(el.querySelector('.links')!.textContent).toContain('ಎಣ್ಣೆಗಳು');
    expect(el.querySelector('.foot')!.textContent).toContain('ಗೌಪ್ಯತಾ ನೀತಿ');
    expect(document.documentElement.lang).toBe('kn');

    langButtons()[0].click();
    fixture.detectChanges();
    expect(el.querySelector('.links')!.textContent).toContain('Shop oils');
  });

  it('footer switch works too', () => {
    el.querySelectorAll<HTMLButtonElement>('.foot-lang button')[1].click();
    fixture.detectChanges();
    expect(TestBed.inject(I18nService).isKn()).toBeTrue();
  });

  it('never links to the hidden super admin page, in either language', () => {
    for (const lang of ['en', 'kn'] as const) {
      TestBed.inject(I18nService).set(lang);
      fixture.detectChanges();
      const links = [...el.querySelectorAll('a')].map(a => a.getAttribute('href') ?? '');
      expect(links.some(h => /super[-_]?admin/i.test(h))).withContext(lang).toBeFalse();
      expect(el.textContent!.toLowerCase()).not.toContain('super admin');
    }
  });

  it('still offers the staff "Mill login" link in the footer', () => {
    const hrefs = [...el.querySelectorAll('.foot a')].map(a => a.getAttribute('href'));
    expect(hrefs).toContain('/admin');
  });
});
