import { TestBed } from '@angular/core/testing';
import { AccountPage } from './account.page';
import { CartService } from '../core/cart.service';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { Order } from '../core/models';
import { CUSTOMER, checkoutFor, clearStorage, logInCustomer, order, page, product, unpaid, variant } from '../../testing/fixtures';

describe('AccountPage', () => {
  beforeEach(() => { clearStorage(); logInCustomer(); spyOn(window, 'scrollTo'); });
  afterEach(clearStorage);
  const HOME = { id: 3, label: 'Home', name: 'Lakshmi', phone: '9845012345', address: '12, SS Puram', city: 'Tumakuru', pincode: '572102', isDefault: true };
  const SHOP = { ...HOME, id: 4, label: 'Shop', isDefault: false };

  function open(orders: Order[] = [order()], addresses = [HOME, SHOP]) {
    const t = page(AccountPage);
    t.http.match('/api/me');
    t.http.expectOne('/api/me/orders').flush(orders);
    t.http.expectOne('/api/me/addresses').flush(addresses);
    return t;
  }

  it('greets the customer and lists orders with their real state', () => {
    const t = open([order(), unpaid({ orderNo: 'SSO-2' }), order({ orderNo: 'SSO-3', status: 'CANCELLED' })]);
    expect(t.text()).toContain('Lakshmi');
    expect(t.page.initials()).toBe('LD');
    expect(t.page.orders().map(o => t.page.statusKind(o))).toEqual(['open', 'unpaid', 'cancelled']);
  });

  it('each tab is a step for the back button', () => {
    const t = open();
    t.click(/Addresses|addresses/);
    expect(t.page.tab()).toBe('addresses');
    expect(t.navigate.calls.mostRecent().args[1]!.queryParams).toEqual({ tab: 'addresses' });
    t.fixture.componentRef.setInput('tab', 'profile');
    t.fixture.detectChanges();
    expect(t.page.tab()).toBe('profile');
    t.fixture.componentRef.setInput('tab', undefined); // back to the first one
    t.fixture.detectChanges();
    expect(t.page.tab()).toBe('orders');
    const n = t.navigate.calls.count();
    t.page.go('orders');
    expect(t.navigate.calls.count()).toBe(n);
  });

  it('only unpaid orders have a pay button, and paying updates the list', async () => {
    const t = open([order(), unpaid({ orderNo: 'SSO-2' })]);
    t.page.open.set('SSO-1');
    t.fixture.detectChanges();
    expect(t.el.querySelector('.actions .btn-gold')).toBeNull();
    t.page.open.set('SSO-2');
    t.fixture.detectChanges();
    spyOn(TestBed.inject(PaymentService), 'pay').and.resolveTo(order({ orderNo: 'SSO-2' }));
    t.el.querySelector<HTMLButtonElement>('.actions .btn-gold')!.click();
    t.http.expectOne('/api/orders/SSO-2/pay').flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.page.orders()[1].paymentStatus).toBe('PAID');
    expect(t.page.msg()!.ok).toBeTrue();
  });

  it('"Order again" uses today\'s price and skips sold-out sizes', async () => {
    const t = open();
    const cart = TestBed.inject(CartService);
    const done = t.page.reorder(order());
    t.http.expectOne('/api/products').flush([product({ variants: [variant({ price: 1500 })] })]);
    await done;
    expect(cart.subtotal()).toBe(1500);
    expect(cart.drawerOpen()).toBeTrue();
  });

  it('"Order again" says so when nothing is available', async () => {
    const t = open();
    const done = t.page.reorder(order());
    t.http.expectOne('/api/products').flush([product({ variants: [variant({ inStock: false })] })]);
    await done;
    expect(TestBed.inject(CartService).count()).toBe(0);
    expect(t.page.msg()!.ok).toBeFalse();
  });

  it('"Order again" without internet shows a message', async () => {
    const t = open();
    const done = t.page.reorder(order());
    t.http.expectOne('/api/products').error(new ProgressEvent('error'));
    await expectAsync(done).toBeResolved();
    expect(t.page.msg()?.text).toContain('internet');
  });

  it('checks an address before saving, then reloads the list', () => {
    const t = open();
    t.page.newAddress();
    expect(t.page.form.phone).toBe(CUSTOMER.phone);
    t.page.saveAddress();
    expect(t.page.msg()!.ok).toBeFalse();
    Object.assign(t.page.form, { address: '1, MG Road', pincode: '572101' });
    t.page.saveAddress();
    t.http.expectOne({ method: 'POST', url: '/api/me/addresses' }).flush(HOME);
    t.http.expectOne({ method: 'GET', url: '/api/me/addresses' }).flush([HOME]);
    expect(t.page.editing()).toBeNull();
    expect(t.page.addresses().length).toBe(1);
  });

  it('edits, sets default and deletes the right address', () => {
    const t = open();
    t.page.editAddress(SHOP);
    t.page.form.city = 'Sira';
    t.page.saveAddress();
    expect(t.http.expectOne('/api/me/addresses/4').request.body.city).toBe('Sira');
    t.page.makeDefault(SHOP);
    expect(t.http.expectOne('/api/me/addresses/4').request.body.isDefault).toBeTrue();
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    t.page.removeAddress(SHOP);
    t.http.expectNone('/api/me/addresses/4');
    confirm.and.returnValue(true);
    t.page.removeAddress(SHOP);
    expect(t.http.expectOne('/api/me/addresses/4').request.method).toBe('DELETE');
  });

  it('saves the profile and changes the password', () => {
    const t = open();
    t.page.profile = { name: ' Lakshmi R ', email: ' ' };
    t.page.saveProfile();
    const req = t.http.expectOne({ method: 'PUT', url: '/api/me' });
    expect(req.request.body).toEqual({ name: 'Lakshmi R', email: null });
    req.flush({ ...CUSTOMER, name: 'Lakshmi R' });
    expect(t.text()).toContain('Lakshmi');
    t.page.pw = { current: 'old', next: 'short' };
    t.page.savePassword();
    t.http.expectNone('/api/me/password');
    t.page.pw.next = 'long-enough';
    t.page.savePassword();
    t.http.expectOne('/api/me/password').flush(null);
    expect(t.page.pw).toEqual({ current: '', next: '' });
  });

  it('says what went wrong and keeps what was typed', async () => {
    const t = open([unpaid()]);
    t.page.profile.name = ' ';
    t.page.saveProfile();
    t.http.expectNone({ method: 'PUT', url: '/api/me' });
    expect(t.page.msg()!.ok).toBeFalse();

    t.page.pw = { current: 'wrong-one', next: 'long-enough' };
    t.page.savePassword();
    t.fail('/api/me/password', 400, 'Current password is wrong');
    expect(t.page.msg()).toEqual({ ok: false, text: 'Current password is wrong' });
    expect(t.page.pw.next).toBe('long-enough');
    expect(t.page.busy()).toBeFalse();

    t.page.editAddress(SHOP);
    t.page.saveAddress();
    t.fail('/api/me/addresses/4', 404, 'Address not found');
    expect(t.page.editing()).not.toBeNull();
    expect(t.page.busy()).toBeFalse();

    spyOn(TestBed.inject(PaymentService), 'pay').and.rejectWith(new PaymentCancelled());
    const paying = t.page.payNow(unpaid());
    t.http.expectOne('/api/orders/SSO-1/pay').flush(checkoutFor(unpaid()));
    await paying;
    expect(t.page.msg()!.ok).toBeFalse();
    expect(t.page.orders()[0].paymentStatus).toBe('PENDING');
    expect(t.page.busy()).toBeFalse();
  });

  it('says so when the saved addresses cannot be loaded', () => {
    const t = page(AccountPage);
    t.http.expectOne('/api/me/orders').flush([]);
    t.fail('/api/me/addresses', 503, 'Please try again');
    expect(t.page.msg()).toEqual({ ok: false, text: 'Please try again' });
  });

  it('an open order moves on by itself', () => {
    const t = open([order(), order({ orderNo: 'SSO-2' })]);
    t.page.open.set('SSO-1');
    t.fixture.detectChanges();
    document.dispatchEvent(new Event('visibilitychange'));
    t.http.expectOne(r => r.url === '/api/orders/SSO-1').flush(order({ status: 'PACKED', updatedAt: '2026-12-18T12:00:00Z' }));
    expect(t.page.orders().map(o => o.status)).toEqual(['PACKED', 'PLACED']);
  });

  it('logs out', () => {
    const t = open();
    t.page.logout();
    expect(localStorage.getItem('sso-user-token')).toBeNull();
    expect(t.navigate).toHaveBeenCalledWith(['/']);
  });
});
