import { TestBed } from '@angular/core/testing';
import { CheckoutPage } from './checkout.page';
import { CartService } from '../core/cart.service';
import { PaymentCancelled, PaymentService } from '../core/payment.service';
import { checkoutFor, clearStorage, logInCustomer, order, page, product, unpaid } from '../../testing/fixtures';

describe('CheckoutPage', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  const SAVED = { id: 3, label: 'Home', name: 'Lakshmi', phone: '9845012345', address: '12, SS Puram', city: 'Tumakuru', pincode: '572102', isDefault: true };

  function open(withCart = true) {
    if (withCart) {
      const p = product();
      localStorage.setItem('sso-cart-v1', JSON.stringify([{ variantId: 11, slug: p.slug, name: p.name, nameKn: p.nameKn, size: '5L', price: 1400, mrp: 2000, imageUrl: null, qty: 1 }]));
    }
    const t = page(CheckoutPage);
    t.http.expectOne('/api/settings').flush({ gateways: ['PHONEPE', 'RAZORPAY'] });
    const pay = spyOn(TestBed.inject(PaymentService), 'pay');
    return { ...t, pay, cart: TestBed.inject(CartService) };
  }
  const fill = (p: CheckoutPage) => Object.assign(p.form, { name: 'Lakshmi Devi', phone: '98450 12345', address: '12, SS Puram', city: 'Tumakuru', pincode: '572102' });

  it('says the cart is empty instead of showing a form', () => {
    const t = open(false);
    expect(t.el.querySelector('form')).toBeNull();
  });

  it('going back to a checkout that was paid shows the shop', async () => {
    const t = open();
    const show = async (persisted: boolean) => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted })); await new Promise(r => setTimeout(r, 5)); };
    t.page.busy.set(true);
    await show(false);
    expect(t.page.busy()).toBeTrue();
    await show(true); // came back from PhonePe without paying: the cart is kept and Pay works again
    expect(t.page.busy()).toBeFalse();
    expect(t.cart.count()).toBe(1);
    expect(t.navigateByUrl).not.toHaveBeenCalled();
    localStorage.setItem('sso-cart-v1', '[]'); // paid, so the payment page emptied it
    sessionStorage.setItem('sso-last-order', JSON.stringify(order()));
    await show(true);
    expect(t.navigateByUrl).toHaveBeenCalledOnceWith('/', { replaceUrl: true });
  });

  it('starts with empty fields and forgets details saved by older versions', () => {
    localStorage.setItem('sso-customer-v1', JSON.stringify({ name: 'Old', address: 'Old street', phone: '9845012345' }));
    const t = open();
    expect(t.page.form.name + t.page.form.phone + t.page.form.address).toBe('');
    expect(JSON.parse(localStorage.getItem('sso-customer-v1')!)).toEqual({ phone: '9845012345' });
  });

  it('offers PhonePe first and adds delivery to the total', () => {
    const t = open();
    expect(t.page.option()).toBe('PHONEPE');
    expect(t.page.total()).toBe(1499);
    t.cart.setQty(11, 2);
    expect(t.page.total()).toBe(2800);
  });

  it('opens the explanation only under the payment option that is picked', async () => {
    const t = open();
    await t.settle();
    const options = () => [...t.el.querySelectorAll('.opt')];
    const explained = () => options().map(o => !!o.querySelector('.pay-box'));
    expect(explained()).toEqual([true, false, false]);
    options()[2].querySelector<HTMLInputElement>('input')!.click();
    await t.settle();
    expect(t.page.option()).toBe('RAZORPAY');
    expect(explained()).toEqual([false, false, true]);
  });

  for (const [what, bad] of [['name', { name: ' ' }], ['mobile number', { phone: '12345' }], ['address', { address: '' }], ['pincode', { pincode: '5721' }]] as const) {
    it(`does not send the order without a valid ${what}`, async () => {
      const t = open();
      Object.assign(fill(t.page), bad);
      await t.page.submit();
      expect(t.page.error()).toBeTruthy();
      t.http.expectNone('/api/orders');
    });
  }

  it('places the order, empties the cart after payment and opens the order page', async () => {
    const t = open();
    t.pay.and.resolveTo(order());
    fill(t.page);
    t.page.option.set('GOOGLE_PAY');
    t.page.submit();
    const req = t.http.expectOne('/api/orders');
    expect(req.request.body).toEqual(jasmine.objectContaining({ phone: '9845012345', email: null, gateway: 'RAZORPAY', items: [{ variantId: 11, qty: 1 }] }));
    expect(JSON.stringify(req.request.body)).not.toContain('1400'); // prices are never sent
    req.flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.pay.calls.mostRecent().args[1]).toBe('google_pay');
    expect(t.cart.count()).toBe(0);
    expect(t.navigate).toHaveBeenCalledWith(['/order', 'SSO-1'], { replaceUrl: true });
  });

  /** First try: order saved, payment window closed. */
  async function closedWindow() {
    const t = open();
    t.pay.and.rejectWith(new PaymentCancelled());
    fill(t.page);
    t.page.submit();
    t.http.expectOne('/api/orders').flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.cart.count()).toBe(1);
    expect(t.page.busy()).toBeFalse();
    return t;
  }

  it('keeps the cart when payment is closed, and pays the same order on the next try', async () => {
    const t = await closedWindow();
    expect(t.page.isRetry()).toBeTrue();
    t.pay.and.resolveTo(order());
    t.page.submit();
    t.http.expectNone('/api/orders');
    t.http.expectOne('/api/orders/SSO-1/pay').flush(checkoutFor(unpaid()));
    await t.settle();
    expect(t.navigate).toHaveBeenCalledWith(['/order', 'SSO-1'], { replaceUrl: true });
  });

  it('makes a new order when the cart changed after the first try', async () => {
    const t = await closedWindow();
    t.cart.setQty(11, 2);
    t.page.submit();
    t.http.expectNone('/api/orders/SSO-1/pay');
    t.http.expectOne('/api/orders').flush(checkoutFor(unpaid({ orderNo: 'SSO-2' })));
    await t.settle();
  });

  it('opens the order instead of charging again when it turns out to be paid already', async () => {
    const t = await closedWindow();
    t.pay.calls.reset();
    t.page.submit();
    t.fail('/api/orders/SSO-1/pay', 409, 'This order is already paid');
    await t.settle();
    t.http.expectOne(r => r.url === '/api/orders/SSO-1' && r.params.get('phone') === '9845012345').flush(order());
    await t.settle();
    expect(t.pay).not.toHaveBeenCalled();
    expect(t.cart.count()).toBe(0);
    expect(t.navigate).toHaveBeenCalledWith(['/order', 'SSO-1'], { replaceUrl: true });
  });

  it('makes a new order when the mill cancelled the unpaid one', async () => {
    const t = await closedWindow();
    t.pay.and.resolveTo(order({ orderNo: 'SSO-2' }));
    t.page.submit();
    t.fail('/api/orders/SSO-1/pay', 409, 'This order was cancelled. Please place a new order.');
    await t.settle();
    t.http.expectOne(r => r.url === '/api/orders/SSO-1').flush(unpaid({ status: 'CANCELLED' }));
    await t.settle();
    t.http.expectOne('/api/orders').flush(checkoutFor(unpaid({ orderNo: 'SSO-2' })));
    await t.settle();
    expect(t.navigate).toHaveBeenCalledWith(['/order', 'SSO-2'], { replaceUrl: true });
  });

  it('shows the server message when a size has just sold out', async () => {
    const t = open();
    fill(t.page);
    t.page.submit();
    t.fail('/api/orders', 409, 'Groundnut Oil 5L is out of stock');
    await t.settle();
    expect(t.text()).toContain('Groundnut Oil 5L is out of stock');
    expect(t.page.busy()).toBeFalse();
  });

  describe('when logged in', () => {
    it('fills the form from a saved address with one tap and does not save it twice', async () => {
      logInCustomer();
      const t = open();
      t.http.expectOne('/api/me/addresses').flush([SAVED]);
      t.page.useAddress(SAVED);
      expect(t.page.form.pincode).toBe('572102');
      expect(t.page.form.email).toBe('l@example.com');
      t.pay.and.resolveTo(order());
      t.page.submit();
      t.http.expectOne('/api/orders').flush(checkoutFor(unpaid()));
      await t.settle();
      t.http.expectNone('/api/me/addresses');
    });

    it('saves a newly typed address to the profile', async () => {
      logInCustomer();
      const t = open();
      t.http.expectOne('/api/me/addresses').flush([]);
      fill(t.page);
      t.pay.and.resolveTo(order());
      t.page.submit();
      t.http.expectOne('/api/orders').flush(checkoutFor(unpaid()));
      await t.settle();
      expect(t.http.expectOne('/api/me/addresses').request.body).toEqual(jasmine.objectContaining({ label: 'Home', phone: '9845012345', pincode: '572102' }));
    });
  });
});
