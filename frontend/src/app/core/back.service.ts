import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router, Scroll } from '@angular/router';

/** Marks the extra browser step that belongs to an open cart, chat or photo. */
const MARK = 'ssoLayer';
/** Pass as a navigation's `info` when only a tab on the same page changes, so the page does not jump to the top. */
export const TAB = 'tab';

/**
 * Added when this file loads, so before the router's own listener: only then can a step that just closed the cart be
 * kept from the router, which would scroll the page to the top. (Chrome does not stop it from a capture listener.)
 */
let onBack: ((e: Event) => void) | undefined;
addEventListener('popstate', e => onBack?.(e));

/**
 * Makes the back button go one step back, on phones and laptops.
 *
 * - While something is open on top of the page (cart, chat, photo) the browser holds one extra step for it, so
 *   back closes it instead of leaving the page. Closing it any other way takes that step out again.
 * - Going back to a page returns to the place the customer had scrolled to, also when its content loads late.
 * - Someone who opens a product or policy link from WhatsApp or Google gets the home page as the step before it.
 */
@Injectable({ providedIn: 'root' })
export class BackService {
  private router = inject(Router);
  private open: { close: () => void }[] = [];
  /** The browser is on the extra step. */
  private pushed = false;
  /** We asked the browser to step back ourselves; its event is not the customer's. */
  private leaving = false;
  private replacing = false;
  private at = location.href;
  private stopScroll?: () => void;

  constructor() {
    const pop = onBack = (e: Event) => this.onPop(e);
    const events = this.router.events.subscribe(e => {
      if (e instanceof NavigationStart && e.navigationTrigger === 'imperative' && this.pushed) {
        // A link inside the cart or chat: the new page takes the extra step's place.
        const nav = this.router.getCurrentNavigation();
        if (nav) { nav.extras.replaceUrl = true; this.replacing = true; }
      } else if (e instanceof NavigationEnd) {
        if (this.replacing) this.pushed = false;
        this.replacing = this.leaving = false;
        this.at = location.href;
        this.later();
      } else if (e instanceof NavigationCancel || e instanceof NavigationError || e instanceof NavigationSkipped) {
        this.replacing = false;
        this.later();
      } else if (e instanceof Scroll) this.onScroll(e);
    });
    inject(DestroyRef).onDestroy(() => { if (onBack === pop) onBack = undefined; events.unsubscribe(); this.stopScroll?.(); });
  }

  /** Back closes this while it is open. Call where a component is created. */
  layer(isOpen: () => boolean, close: () => void) {
    const me = { close };
    const set = (on: boolean) => {
      this.open = this.open.filter(x => x !== me);
      if (on) this.open.push(me);
      this.later();
    };
    effect(() => { const on = isOpen(); untracked(() => set(on)); });
    inject(DestroyRef).onDestroy(() => set(false));
  }

  /** Once, when the website opens. */
  start() {
    const before = history.state;
    const type = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    const fromUs = document.referrer.startsWith(location.origin + '/');
    const first = this.router.events.subscribe(e => {
      if (!(e instanceof NavigationEnd)) return;
      first.unsubscribe();
      // Reloaded while the cart or chat was open: it is closed now, so drop its step.
      if (before?.[MARK]) { this.leaving = true; history.back(); }
      else if (!before && type === 'navigate' && !fromUs) this.homeBefore();
    });
  }

  /** Puts the home page one step before the page the visitor landed on. */
  homeBefore() {
    if (location.pathname === '/' || /^\/(admin|super|payment)/.test(location.pathname)) return;
    const state = history.state, url = location.href;
    history.replaceState(null, '', '/');
    history.pushState(state, '', url);
  }

  private later() { setTimeout(() => this.settle()); }

  private settle() {
    if (this.leaving || this.router.getCurrentNavigation()) return; // runs again when that is done
    if (this.open.length && !this.pushed) {
      this.pushed = true;
      this.at = location.href;
      history.pushState({ ...history.state, [MARK]: true }, '', this.at);
    } else if (!this.open.length && this.pushed) {
      this.pushed = false;
      this.leaving = true;
      history.back();
    }
  }

  private onPop(e: Event) {
    const samePage = location.href === this.at;
    if (this.leaving) {
      this.leaving = false;
      if (samePage) e.stopImmediatePropagation();
      this.later();
    } else if (this.pushed) {
      this.pushed = false;
      if (!samePage) return;
      e.stopImmediatePropagation();
      this.open[this.open.length - 1]?.close();
      this.later();
    } else if (samePage && history.state?.[MARK]) {
      // Forward, onto the step of something already closed.
      e.stopImmediatePropagation();
      this.leaving = true;
      history.back();
    }
  }

  private onScroll(e: Scroll) {
    this.stopScroll?.();
    if (e.position) this.restore(e.position[1]);
    else if (e.anchor) return; // the router scrolls to it
    else if (e.routerEvent instanceof NavigationSkipped) scrollTo({ top: 0 }); // a link to the page already open
    else if (this.router.lastSuccessfulNavigation?.extras.info !== TAB) scrollTo({ top: 0, behavior: 'instant' });
  }

  /** The oils load after the page does, so keep trying until the page is long enough, or the customer scrolls. */
  private restore(top: number) {
    const started = Date.now();
    const signs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const stop = () => { clearInterval(timer); signs.forEach(s => removeEventListener(s, stop)); };
    const go = () => {
      scrollTo({ top, behavior: 'instant' });
      const took = Date.now() - started;
      if (took > 4000 || (took > 400 && Math.abs(scrollY - top) < 2)) stop();
    };
    const timer = setInterval(go, 50);
    signs.forEach(s => addEventListener(s, stop, { passive: true }));
    this.stopScroll = stop;
    go();
  }
}
