import { TestBed } from '@angular/core/testing';
import { TrackPage } from './track.page';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { checkoutFor, clearStorage, order, page, unpaid } from '../../testing/fixtures';

describe('TrackPage', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);
  const isTrack = (r: any) => r.url === '/api/orders/SSO-1' && r.params.get('phone') === '9845012345';

  it('needs both the order number and the mobile number', () => {
    const t = page(TrackPage);
    t.page.orderNo = 'SSO-1';
    t.page.find();
    expect(t.page.error()).toBeTruthy();
    t.http.expectNone(() => true);
  });

  it('opens straight away from a link when the number is known', () => {
    localStorage.setItem('sso-customer-v1', '{"phone":"9845012345"}');
    const t = page(TrackPage, { no: 'SSO-1' });
    t.http.expectOne(isTrack).flush(order());
    expect(t.text()).toContain('Groundnut Oil');
    expect(t.page.busy()).toBeFalse();
  });

  it('moves to the next step without pressing Track again', () => {
    localStorage.setItem('sso-customer-v1', '{"phone":"9845012345"}');
    const t = page(TrackPage, { no: 'SSO-1' });
    t.http.expectOne(isTrack).flush(order());
    t.fixture.detectChanges();
    document.dispatchEvent(new Event('visibilitychange')); // the customer comes back to the tab
    t.http.expectOne(isTrack).flush(order({ status: 'PACKED', updatedAt: '2026-12-18T12:00:00Z' }));
    t.fixture.detectChanges();
    expect(t.el.querySelectorAll('.timeline .done').length).toBe(3);
  });

  it('shows "not found" and hides the previous order', () => {
    const t = page(TrackPage);
    Object.assign(t.page, { orderNo: ' SSO-1 ', phone: '9845012345' });
    t.page.order.set(order());
    t.page.find();
    t.http.expectOne(isTrack).flush({ message: 'No order found' }, { status: 404, statusText: 'x' });
    expect(t.text()).toContain('No order found');
    expect(t.page.order()).toBeNull();
  });

  it('lets an unpaid order be paid', async () => {
    const t = page(TrackPage);
    t.page.phone = '9845012345';
    t.page.order.set(unpaid());
    const pay = spyOn(TestBed.inject(PaymentService), 'pay').and.rejectWith(new PaymentCancelled());
    t.click(/1499/);
    t.http.expectOne('/api/orders/SSO-1/pay').flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.page.error()).toBeTruthy();
    pay.and.resolveTo(order());
    t.click(/1499/);
    t.http.expectOne('/api/orders/SSO-1/pay').flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.page.order()!.paymentStatus).toBe('PAID');
    expect(() => t.click(/1499/)).toThrow(); // no pay button any more
  });
});
