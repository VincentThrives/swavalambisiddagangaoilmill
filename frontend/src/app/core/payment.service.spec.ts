import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PHONEPE_PENDING_KEY, PaymentCancelled, PaymentService } from './payment.service';
import { checkoutFor, clearStorage, order, unpaid } from '../../testing/fixtures';

describe('PaymentService', () => {
  let pay: PaymentService;
  let http: HttpTestingController;
  /** The options given to the (fake) Razorpay window. */
  let opened: any;

  beforeEach(() => {
    clearStorage();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    pay = TestBed.inject(PaymentService);
    http = TestBed.inject(HttpTestingController);
    opened = null;
    window.Razorpay = function (o: any) { opened = o; return { on() {}, open() {} }; };
  });
  afterEach(() => { http.verify(); delete window.Razorpay; clearStorage(); });

  const tick = () => new Promise(r => setTimeout(r));

  it('Razorpay: opens the window for the server\'s order and amount, then asks the server to verify', async () => {
    const done = pay.pay(checkoutFor(unpaid(), 'RAZORPAY', false), 'google_pay');
    await tick();
    expect(opened).toEqual(jasmine.objectContaining({ key: 'key', order_id: 'order_1', amount: 149900 }));
    expect(opened.config.display.blocks.app.name).toBe('Pay with Google Pay');
    opened.handler({ razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' });
    await tick();
    const req = http.expectOne('/api/orders/SSO-1/verify');
    expect(req.request.body).toEqual({ razorpayOrderId: 'order_1', razorpayPaymentId: 'pay_1', razorpaySignature: 'sig' });
    req.flush(order());
    expect((await done).paymentStatus).toBe('PAID');
  });

  it('Razorpay: closing the window is a cancelled payment, not a paid one', async () => {
    const done = pay.pay(checkoutFor(unpaid(), 'RAZORPAY', false));
    await tick();
    opened.modal.ondismiss();
    await expectAsync(done).toBeRejectedWithError(PaymentCancelled);
  });

  it('is not paid if the server rejects the signature', async () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const done = pay.pay(checkoutFor(unpaid()));
    await tick();
    http.expectOne('/api/orders/SSO-1/verify').flush({ message: 'no' }, { status: 400, statusText: 'Bad' });
    await expectAsync(done).toBeRejected();
  });

  it('PhonePe: remembers the order and leaves for PhonePe', async () => {
    pay.pay(checkoutFor(unpaid(), 'PHONEPE', false));
    await tick();
    expect(JSON.parse(sessionStorage.getItem(PHONEPE_PENDING_KEY)!)).toEqual({ orderNo: 'SSO-1', phone: '9845012345' });
    expect((window as any).leftForPhonePe).toBeTrue();
  });

  it('test mode: saying no cancels', async () => {
    spyOn(window, 'confirm').and.returnValue(false);
    await expectAsync(pay.pay(checkoutFor(unpaid()))).toBeRejectedWithError(PaymentCancelled);
    await expectAsync(pay.pay(checkoutFor(unpaid(), 'PHONEPE'))).toBeRejectedWithError(PaymentCancelled);
  });
});
