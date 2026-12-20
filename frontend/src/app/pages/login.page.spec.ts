import { LoginPage } from './login.page';
import { CUSTOMER, clearStorage, logInCustomer, page } from '../../testing/fixtures';

describe('LoginPage', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('logs in and goes back to where the customer was', () => {
    const t = page(LoginPage, { next: '/checkout' });
    Object.assign(t.page, { phone: '+91 98450 12345', password: 'secret12' });
    t.page.submit();
    const req = t.http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ phone: '9845012345', password: 'secret12' });
    req.flush({ token: 'T', customer: CUSTOMER });
    expect(localStorage.getItem('sso-user-token')).toBe('T');
    expect(t.navigateByUrl).toHaveBeenCalledOnceWith('/checkout', { replaceUrl: true });
  });

  for (const next of ['https://evil.test', '//evil.test', '']) {
    it(`never leaves the site after login (next="${next}")`, () => {
      const t = page(LoginPage, { next });
      Object.assign(t.page, { phone: '9845012345', password: 'secret12' });
      t.page.submit();
      t.http.expectOne('/api/auth/login').flush({ token: 'T', customer: CUSTOMER });
      expect(t.navigateByUrl).toHaveBeenCalledOnceWith('/account', { replaceUrl: true });
    });
  }

  it('checks the form before calling the server', () => {
    const t = page(LoginPage);
    t.page.submit();
    expect(t.page.error()).toBeTruthy();
    t.page.phone = '9845012345';
    t.page.submit();
    expect(t.page.error()).toBeTruthy();
    t.page.switch('register');
    Object.assign(t.page, { name: 'Asha', password: 'short' });
    t.page.submit();
    expect(t.page.error()).toContain('8');
    t.http.expectNone(() => true);
  });

  it('creates an account, and shows the server message when the number is taken', () => {
    const t = page(LoginPage);
    t.page.switch('register');
    Object.assign(t.page, { name: ' Asha ', phone: '9845012345', password: 'secret12' });
    t.page.submit();
    const req = t.http.expectOne('/api/auth/register');
    expect(req.request.body).toEqual({ name: 'Asha', phone: '9845012345', email: null, password: 'secret12' });
    req.flush({ message: 'An account with this mobile number already exists.' }, { status: 409, statusText: 'x' });
    expect(t.text()).toContain('already exists');
    expect(t.page.busy()).toBeFalse();
  });

  it('skips the form when already logged in', async () => {
    logInCustomer();
    const t = page(LoginPage);
    await t.settle();
    expect(t.navigateByUrl).toHaveBeenCalledWith('/account', { replaceUrl: true });
  });
});
