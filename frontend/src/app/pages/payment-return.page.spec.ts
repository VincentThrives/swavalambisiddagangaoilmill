import { TestBed } from '@angular/core/testing';
import { PaymentReturnPage } from './payment-return.page';
import { CartService } from '../core/cart.service';
import { clearStorage, order, page, product, unpaid } from '../../testing/fixtures';

describe('PaymentReturnPage (back from PhonePe)', () => {
  const URL = '/api/orders/SSO-1/phonepe/check';
  beforeEach(() => {
    clearStorage();
    sessionStorage.setItem('sso-phonepe-pending', JSON.stringify({ orderNo: 'SSO-1', phone: '9845012345' }));
  });
  afterEach(() => { jasmine.clock().uninstall(); clearStorage(); });

  it('paid: empties the cart and opens the order', async () => {
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    const cart = TestBed.inject(CartService);
    cart.add(product(), product().variants[0]);
    const req = t.http.expectOne(URL);
    expect(req.request.body).toEqual({ phone: '9845012345' });
    req.flush({ state: 'COMPLETED', order: order() });
    await t.settle();
    expect(cart.count()).toBe(0);
    expect(sessionStorage.getItem('sso-phonepe-pending')).toBeNull();
    expect(t.navigate).toHaveBeenCalledWith(['/order', 'SSO-1'], { replaceUrl: true });
  });

  it('failed: says so and keeps the cart', async () => {
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    const cart = TestBed.inject(CartService);
    cart.add(product(), product().variants[0]);
    t.http.expectOne(URL).flush({ state: 'FAILED', order: unpaid() });
    await t.settle();
    expect(t.page.view()).toBe('failed');
    expect(cart.count()).toBe(1);
    expect(t.navigate).not.toHaveBeenCalled();
  });

  it('a wrong mobile number asks for it; a server problem can be tried again', async () => {
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    t.fail(URL, 404, 'No order');
    await t.settle();
    expect(t.page.view()).toBe('need-phone');
    t.page.usePhone();
    t.fail(URL, 502, 'PhonePe returned an error');
    await t.settle();
    expect(t.text()).toContain('PhonePe returned an error');
  });

  it('opened on another device: asks for the mobile number first', () => {
    sessionStorage.clear();
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    expect(t.page.view()).toBe('need-phone');
    t.http.expectNone(URL);
  });

  it('opened without an order: goes to Track order', () => {
    expect(page(PaymentReturnPage).navigate).toHaveBeenCalledWith(['/track']);
  });

  const microtasks = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

  it('pending: checks six times, then stops and offers "check again"', async () => {
    jasmine.clock().install();
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    for (let i = 0; i < 6; i++) {
      t.http.expectOne(URL).flush({ state: 'PENDING', order: unpaid() });
      await microtasks();
      jasmine.clock().tick(3001);
    }
    expect(t.page.view()).toBe('pending');
    t.http.expectNone(URL);
  });

  it('leaving the page stops the checking and never pulls the customer back', async () => {
    jasmine.clock().install();
    const t = page(PaymentReturnPage, { order: 'SSO-1' });
    const req = t.http.expectOne(URL);
    t.fixture.destroy();
    if (!req.cancelled) req.flush({ state: 'PENDING', order: unpaid() });
    await microtasks();
    jasmine.clock().tick(3001);
    t.http.expectNone(URL);
  });
});
