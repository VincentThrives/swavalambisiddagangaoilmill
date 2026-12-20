import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, Scroll, provideRouter } from '@angular/router';
import { BackService, TAB } from './back.service';

@Component({ standalone: true, template: '' })
class Blank {}

describe('Back button', () => {
  const cart = signal(false), chat = signal(false);
  let back: BackService, router: Router;
  const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
  const set = async (s: typeof cart, on: boolean) => { s.set(on); TestBed.flushEffects(); await wait(); };
  const onStep = () => !!history.state?.ssoLayer;
  const press = async () => { history.back(); await wait(120); TestBed.flushEffects(); await wait(120); };

  beforeEach(async () => {
    cart.set(false); chat.set(false);
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'a', component: Blank }, { path: 'b', component: Blank }])] });
    back = TestBed.inject(BackService);
    router = TestBed.inject(Router);
    TestBed.runInInjectionContext(() => {
      back.layer(cart, () => cart.set(false));
      back.layer(chat, () => chat.set(false));
    });
    TestBed.flushEffects();
    await wait();
  });
  afterEach(async () => { cart.set(false); chat.set(false); TestBed.flushEffects(); await wait(150); expect(onStep()).toBeFalse(); });

  it('closes what is open, and nothing else', async () => {
    const router = jasmine.createSpy('the router\'s listener');
    addEventListener('popstate', router);
    await set(cart, true);
    expect(onStep()).toBeTrue();
    await press();
    removeEventListener('popstate', router);
    expect(router).withContext('it would scroll the page to the top').not.toHaveBeenCalled();
    expect(cart()).toBeFalse();
    expect(onStep()).toBeFalse();
  });

  it('closing with the X leaves no extra step behind', async () => {
    await set(cart, true);
    await set(cart, false);
    await wait(120);
    expect(onStep()).toBeFalse();
    await set(chat, true); // and it still works the next time
    await press();
    expect(chat()).toBeFalse();
  });

  it('with two things open, closes the newest one first', async () => {
    await set(chat, true);
    await set(cart, true);
    await press();
    expect([chat(), cart()]).toEqual([true, false]);
    await press();
    expect(chat()).toBeFalse();
  });

  it('going from the chat to the cart needs one step, not two', async () => {
    await set(chat, true);
    const length = history.length;
    chat.set(false); cart.set(true); TestBed.flushEffects(); await wait();
    expect(history.length).toBe(length);
    await press();
    expect(cart()).toBeFalse();
  });

  it('a link inside the cart takes the place of its step; other links do not', async () => {
    await router.navigateByUrl('/a');
    expect(router.lastSuccessfulNavigation!.extras.replaceUrl).toBeFalsy();
    await set(cart, true);
    const go = router.navigateByUrl('/b');
    cart.set(false);
    await go;
    TestBed.flushEffects();
    await wait();
    expect(router.lastSuccessfulNavigation!.extras.replaceUrl).toBeTrue();
    // In this test the router's address bar is a pretend one, so the real step is still there: take it out.
    history.back();
    await wait(120);
  });

  it('puts the home page before the page a visitor landed on', () => {
    const replace = spyOn(history, 'replaceState'), push = spyOn(history, 'pushState');
    back.homeBefore();
    expect(replace).toHaveBeenCalledOnceWith(null, '', '/');
    expect(push).toHaveBeenCalledOnceWith(history.state, '', location.href);
  });

  describe('scrolling', () => {
    const scrolled = (position: [number, number] | null, anchor: string | null = null) =>
      (router.events as any).next(new Scroll(new NavigationEnd(1, '/', '/'), position, anchor));

    it('returns to the same place once the page is long enough', async () => {
      const tall = document.createElement('div');
      document.body.append(tall);
      scrolled([0, 1500]);
      await wait(150);
      expect(scrollY).toBeLessThan(1500);
      tall.style.height = '5000px'; // the oils arrive
      await wait(700);
      expect(Math.round(scrollY)).toBe(1500);
      scrollTo({ top: 10, behavior: 'instant' });
      await wait(150);
      expect(scrollY).toBe(10); // and lets go
      scrolled(null);
      expect(scrollY).toBe(0);
      tall.remove();
    });

    it('stops as soon as the customer scrolls', async () => {
      const to = spyOn(window, 'scrollTo');
      scrolled([0, 99999]);
      dispatchEvent(new Event('touchstart'));
      const n = to.calls.count();
      await wait(150);
      expect(to.calls.count()).toBe(n);
    });

    it('leaves the page where it is when only a tab changed, or for an #anchor', async () => {
      await router.navigateByUrl('/a', { info: TAB });
      await wait();
      const to = spyOn(window, 'scrollTo');
      scrolled(null);
      scrolled(null, 'oils');
      expect(to).not.toHaveBeenCalled();
    });
  });
});
