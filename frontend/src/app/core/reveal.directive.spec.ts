import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CountUpDirective, RevealDirective } from './reveal.directive';

@Component({
  standalone: true, imports: [RevealDirective, CountUpDirective],
  template: `<p reveal="120">Hello</p><b [countUp]="169" suffix="+"></b><i [countUp]="4.9" [decimals]="1"></i>`,
})
class Host {}

describe('Scroll-in animations', () => {
  const Real = window.IntersectionObserver;
  let seen: { el?: Element; cb: (e: { isIntersecting: boolean }[]) => void; stopped: boolean }[];

  beforeEach(() => {
    seen = [];
    (window as any).IntersectionObserver = class {
      me: (typeof seen)[0];
      constructor(cb: any) { seen.push(this.me = { cb, stopped: false }); }
      observe(el: Element) { this.me.el = el; }
      disconnect() { this.me.stopped = true; }
    };
  });
  afterEach(() => { window.IntersectionObserver = Real; });

  function open(reduced: boolean) {
    spyOn(window, 'matchMedia').and.returnValue({ matches: reduced } as MediaQueryList);
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, p: el.querySelector('p')!, b: el.querySelector('b')!, i: el.querySelector('i')! };
  }

  it('shows an element only once it is on screen, after its delay', () => {
    const t = open(false);
    expect(t.p.style.transitionDelay).toBe('120ms');
    seen[0].cb([{ isIntersecting: false }]);
    expect(t.p.classList).not.toContain('in');
    seen[0].cb([{ isIntersecting: true }]);
    expect(t.p.classList).toContain('in');
    expect(seen[0].stopped).toBeTrue();
  });

  it('counts up to exactly the real number', () => {
    const t = open(false);
    expect(t.b.textContent).toBe('0+');
    spyOn(window, 'requestAnimationFrame').and.callFake(cb => { cb(performance.now() + 5000); return 1; });
    seen[1].cb([{ isIntersecting: false }]);
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
    seen[1].cb([{ isIntersecting: true }]);
    seen[2].cb([{ isIntersecting: true }]);
    t.f.detectChanges();
    expect(t.b.textContent).toBe('169+');
    expect(t.i.textContent).toBe('4.9');
  });

  it('shows everything at once for people who turned animations off', () => {
    const t = open(true);
    expect(t.p.classList).toContain('in');
    expect(t.b.textContent).toBe('169+');
    expect(seen.length).toBe(0);
  });

  it('stops watching when the page closes', () => {
    open(false).f.destroy();
    expect(seen.every(s => s.stopped)).toBeTrue();
  });
});
