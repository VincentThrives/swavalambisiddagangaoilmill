import { Directive, ElementRef, OnDestroy, OnInit, effect, inject, input, signal } from '@angular/core';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fades and lifts an element in the first time it scrolls into view. `reveal="120"` delays it 120 ms. */
@Directive({ selector: '[reveal]', standalone: true, host: { class: 'rv' } })
export class RevealDirective implements OnInit, OnDestroy {
  reveal = input<string | number>('');
  private el = inject(ElementRef<HTMLElement>);
  private io?: IntersectionObserver;

  ngOnInit() {
    const node = this.el.nativeElement as HTMLElement;
    const delay = Number(this.reveal()) || 0;
    if (delay) node.style.transitionDelay = `${delay}ms`;
    if (reduced() || !('IntersectionObserver' in window)) { node.classList.add('in'); return; }
    this.io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { node.classList.add('in'); this.io?.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    this.io.observe(node);
  }
  ngOnDestroy() { this.io?.disconnect(); }
}

/** A number that counts up once it is on screen, e.g. <span [countUp]="169" suffix="+"></span>. */
@Directive({ selector: '[countUp]', standalone: true })
export class CountUpDirective implements OnInit, OnDestroy {
  countUp = input.required<number>();
  decimals = input(0);
  suffix = input('');
  private el = inject(ElementRef<HTMLElement>);
  private io?: IntersectionObserver;
  private shown = signal(0);

  constructor() {
    effect(() => {
      (this.el.nativeElement as HTMLElement).textContent = this.shown().toFixed(this.decimals()) + this.suffix();
    });
  }

  ngOnInit() {
    const target = this.countUp();
    if (reduced() || !('IntersectionObserver' in window)) { this.shown.set(target); return; }
    this.io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      this.io?.disconnect();
      const start = performance.now(), dur = 1400;
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / dur);
        this.shown.set(target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    this.io.observe(this.el.nativeElement);
  }
  ngOnDestroy() { this.io?.disconnect(); }
}
