import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';
import { AdminLoginPage } from './admin-login.page';
import { AdminPage } from './admin.page';
import { TeamPanelComponent } from './team-panel.component';
import { AuthService, adminGuard, superGuard } from '../../core/auth.service';
import { customerGuard } from '../../core/account.service';
import { routes } from '../../app.routes';
import { catalogue, clearStorage, order, page, unpaid } from '../../../testing/fixtures';

beforeEach(clearStorage);
afterEach(clearStorage);

const STATS = { todayOrders: 1, pendingOrders: 2, totalOrders: 3, revenue: 5000, litresSold: 20, openEnquiries: 1, unpaidOrders: 1, revenueByProduct: { 'Groundnut Oil': 4000, 'Coconut Oil': 1000 } };

describe('AdminPage', () => {
  const ORDERS = [
    order({ id: 1, orderNo: 'SSO-1' }),
    unpaid({ id: 2, orderNo: 'SSO-2', customerName: 'Ravi' }),
    order({ id: 3, orderNo: 'SSO-3', status: 'DELIVERED' }),
    order({ id: 4, orderNo: 'SSO-4', status: 'CANCELLED' }),
  ];
  function open(role: 'ADMIN' | 'SUPER_ADMIN' = 'ADMIN') {
    sessionStorage.setItem('sso-admin-session', JSON.stringify({ token: 't', username: 'ravi', name: 'Ravi', role }));
    const t = page(AdminPage);
    t.http.expectOne('/api/admin/stats').flush(STATS);
    t.http.expectOne('/api/admin/orders').flush(ORDERS);
    t.http.expectOne('/api/admin/products').flush(catalogue());
    t.http.expectOne('/api/admin/enquiries').flush([{ id: 9, name: 'Hotel', phone: '9845012345', kind: 'Bulk', message: 'Hi', handled: false, createdAt: '2026-12-18T10:00:00Z' }]);
    t.fixture.detectChanges();
    return t;
  }
  const shown = (t: ReturnType<typeof open>) => t.page.visibleOrders().map(o => o.id);

  it('opens on paid orders still to deliver; filters and search find the rest', () => {
    const t = open();
    expect(shown(t)).toEqual([1]);
    t.page.filter.set('UNPAID');
    expect(shown(t)).toEqual([2]);
    t.page.filter.set('ALL');
    expect(shown(t)).toEqual([1, 2, 3, 4]);
    t.page.q.set(' ravi ');
    expect(shown(t)).toEqual([2]);
  });

  it('offers a ready WhatsApp message after a status change, even when the order leaves the list', () => {
    const t = open();
    t.page.setStatus(t.page.orders()[0], 'DELIVERED');
    t.http.expectOne('/api/admin/orders/SSO-1/status').flush(order({ status: 'DELIVERED' }));
    expect(shown(t)).toEqual([]);
    expect(t.text()).toContain('SSO-1 is now Delivered');
    const link = t.el.querySelector<HTMLAnchorElement>('.moved a')!.href;
    expect(link).toContain('https://wa.me/919845012345?text=');
    const msg = decodeURIComponent(link);
    expect(msg).toContain('Namaste Lakshmi, your order SSO-1');
    expect(msg).toContain('has been delivered');
    expect(msg).toContain('ತಲುಪಿದೆ');
    expect(msg).toContain('/track?no=SSO-1');
    expect(t.page.updateLink(unpaid())).toBeNull();
  });

  it('has the right WhatsApp words for every step, and a free link to ask for a review', () => {
    const t = open();
    const said = (status: any) => decodeURIComponent(t.page.updateLink(order({ status }))!);
    expect(said('PLACED')).toContain('has been received');
    expect(said('CONFIRMED')).toContain('is confirmed');
    expect(said('PACKED')).toContain('is packed');
    expect(said('OUT_FOR_DELIVERY')).toContain('is out for delivery');
    expect(said('CANCELLED')).toContain('has been cancelled');
    const ask = decodeURIComponent(t.page.askReview(order()));
    expect(ask).toContain('https://wa.me/919845012345');
    expect(ask).toContain('/track?no=SSO-1');
  });

  it('a refused status change goes back to the real status and says why', async () => {
    const t = open();
    await t.settle();
    const select = () => t.el.querySelector<HTMLSelectElement>('select.status')!;
    expect(select().value).toBe('PLACED');
    select().value = 'PACKED';
    select().dispatchEvent(new Event('change'));
    await t.settle();
    t.fail('/api/admin/orders/SSO-1/status', 409, 'This order is not paid yet.');
    await t.settle();
    expect(t.text()).toContain('not paid yet');
    expect(select().value).toBe('PLACED');
    expect(t.page.justMoved()).toBeNull();
  });

  it('looks for new orders every minute, without touching prices being edited', () => {
    jasmine.clock().install();
    try {
      const t = open();
      jasmine.clock().tick(60_500);
      t.http.expectOne('/api/admin/orders').flush([order({ id: 8, orderNo: 'SSO-8' })]);
      t.http.expectNone('/api/admin/products');
      expect(shown(t)).toEqual([8]);
      t.http.expectOne('/api/admin/stats').flush(STATS);
      t.fixture.destroy();
      jasmine.clock().tick(120_000);
      t.http.expectNone('/api/admin/orders');
    } finally { jasmine.clock().uninstall(); }
  });

  it('an unpaid order can only be cancelled', () => {
    const t = open();
    t.page.filter.set('UNPAID');
    t.fixture.detectChanges();
    expect(t.el.querySelector('select.status')).toBeNull();
    t.click('Cancel unpaid order');
    const req = t.http.expectOne('/api/admin/orders/SSO-2/status');
    expect(req.request.body).toEqual({ status: 'CANCELLED' });
    req.flush(unpaid({ id: 2, status: 'CANCELLED' }));
    expect(shown(t)).toEqual([]);
  });

  it('saves a price and shows a refused one as an error', () => {
    const t = open();
    const p = t.page.products()[0];
    p.variants[0].price = 1450;
    t.page.save(p);
    const req = t.http.expectOne('/api/admin/products/1');
    expect(req.request.body.variants[0]).toEqual({ id: 11, price: 1450, mrp: 2000, inStock: true });
    req.flush(p);
    expect(t.page.saved()).toBe(1);
    t.page.save(p);
    t.fail('/api/admin/products/1', 400, 'Price must be above zero');
    expect(t.text()).toContain('Price must be above zero');
  });

  it('marks an enquiry handled', () => {
    const t = open();
    t.page.mark(t.page.enquiries()[0], true);
    t.http.expectOne('/api/admin/enquiries/9').flush({ ...t.page.enquiries()[0], handled: true });
    expect(t.page.enquiries()[0].handled).toBeTrue();
  });

  it('exports a CSV that Excel cannot be tricked into running', async () => {
    const t = open();
    t.page.orders.set([order({ customerName: '=HYPERLINK("http://evil.test","x")', address: '+1 "Main" road' })]);
    let blob!: Blob;
    spyOn(URL, 'createObjectURL').and.callFake((b: any) => { blob = b; return '#csv'; });
    spyOn(HTMLAnchorElement.prototype, 'click');
    t.page.exportCsv();
    const csv = await blob.text();
    expect(csv).toContain('"SSO-1"');
    expect(csv).toContain('""Main"" road');
    expect(csv).not.toMatch(/(^|,)"[=+\-@]/m);
  });

  it('the address can open a tab, but Team only for the super admin', () => {
    const a = open();
    a.fixture.componentRef.setInput('tab', 'reviews');
    a.fixture.detectChanges();
    expect(a.page.tab()).toBe('reviews');
    a.fixture.componentRef.setInput('tab', 'team');
    a.fixture.detectChanges();
    expect(a.page.tab()).toBe('orders');
  });

  it('only the super admin sees the Team tab; logging out goes to the right login', () => {
    const a = open();
    expect(a.text()).not.toContain('Team');
    a.page.logout();
    expect(a.navigate).toHaveBeenCalledWith(['/admin/login']);
    TestBed.resetTestingModule();
    const s = open('SUPER_ADMIN');
    expect(s.text()).toContain('Team');
    s.page.logout();
    expect(s.navigate).toHaveBeenCalledWith(['/superadmin']);
  });
});

describe('AdminLoginPage', () => {
  it('uses the mill login, or the hidden owner login on /superadmin', () => {
    const t = page(AdminLoginPage);
    expect(document.querySelector('meta[name=robots]')!.getAttribute('content')).toContain('noindex');
    Object.assign(t.page, { username: 'ravi', password: 'pw' });
    t.page.login();
    t.fail('/api/admin/login', 401, 'Wrong username or password');
    expect(t.text()).toContain('Wrong username or password');
    expect(t.page.busy()).toBeFalse();
    t.page.login();
    t.http.expectOne('/api/admin/login').flush({ token: 't', username: 'ravi', name: 'Ravi', role: 'ADMIN' });
    expect(t.navigate).toHaveBeenCalledWith(['/admin'], { replaceUrl: true });

    TestBed.resetTestingModule();
    sessionStorage.clear();
    const s = page(AdminLoginPage, { superMode: true });
    s.page.login();
    s.http.expectOne('/api/superadmin/login').flush({ token: 's', username: 'o', name: 'Owner', role: 'SUPER_ADMIN' });
    expect(TestBed.inject(AuthService).isSuper()).toBeTrue();
    expect(s.navigate).toHaveBeenCalledWith(['/superadmin/dashboard'], { replaceUrl: true });
  });
});

describe('TeamPanelComponent', () => {
  const RAVI = { id: 1, username: 'ravi', name: 'Ravi', active: true, createdAt: '2026-12-18T10:00:00Z', lastLoginAt: null };
  const URL = '/api/superadmin/admins';
  function open() {
    const t = page(TeamPanelComponent);
    t.http.expectOne(URL).flush([RAVI]);
    t.fixture.detectChanges();
    return t;
  }

  it('says what went wrong instead of pretending it worked', () => {
    const t = open();
    spyOn(window, 'confirm').and.returnValue(true);
    spyOn(window, 'prompt').and.returnValue('long-enough');
    t.page.toggle(RAVI);
    t.fail(URL + '/1', 404, 'Admin not found');
    expect(t.page.msg()).toEqual({ ok: false, text: 'Admin not found' });
    t.page.reset(RAVI);
    t.http.expectOne(r => r.url.startsWith(URL + '/1/')).flush({ message: 'Too short' }, { status: 400, statusText: 'x' });
    expect(t.page.msg()!.text).toBe('Too short');
    t.page.startAdd();
    t.page.draft = { name: 'Manju', username: 'ravi', password: 'long-enough' };
    t.page.create();
    t.fail(URL, 409, 'That username is taken');
    expect(t.page.msg()!.text).toBe('That username is taken');
    expect(t.page.adding()).toBeTrue();
  });

  it('suggests a strong password and checks the form before creating', () => {
    const t = open();
    t.page.startAdd();
    expect(t.page.draft.password).toMatch(/^[A-Za-z2-9]{12}$/);
    expect(t.page.suggest()).not.toBe(t.page.suggest());
    for (const username of ['ab', 'two words', '']) {
      t.page.draft = { name: 'Manju', username, password: 'long-enough' };
      t.page.create();
    }
    t.http.expectNone(r => r.method === 'POST');
    t.page.draft = { name: ' Manju ', username: 'manju', password: 'long-enough' };
    t.page.create();
    const req = t.http.expectOne({ method: 'POST', url: URL });
    expect(req.request.body.name).toBe('Manju');
    req.flush({ ...RAVI, username: 'manju' });
    t.http.expectOne({ method: 'GET', url: URL }).flush([]);
    expect(t.page.adding()).toBeFalse();
    expect(t.text()).not.toContain('long-enough');
  });

  it('asks before turning off or removing a login, and refuses a short new password', () => {
    const t = open();
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    const prompt = spyOn(window, 'prompt').and.returnValue('short');
    t.click('Turn off');
    t.click('Remove');
    t.click('Reset password');
    t.http.expectNone(URL + '/1');
    t.http.expectNone(URL + '/1/password');
    confirm.and.returnValue(true);
    prompt.and.returnValue('long-enough');
    t.click('Turn off');
    expect(t.http.expectOne(URL + '/1').request.body).toEqual({ active: false });
    t.click('Remove');
    expect(t.http.expectOne(URL + '/1').request.method).toBe('DELETE');
    t.click('Reset password');
    expect(t.http.expectOne(URL + '/1/password').request.body).toEqual({ password: 'long-enough' });
  });
});

describe('Routes', () => {
  const at = (path: string) => routes.find(r => r.path === path) as Route;
  it('private pages are guarded', () => {
    expect(at('account').canActivate).toEqual([customerGuard]);
    expect(at('admin').canActivate).toEqual([adminGuard]);
    expect(at('superadmin/dashboard').canActivate).toEqual([superGuard]);
  });
  it('every page loads', async () => {
    for (const r of routes) if (r.loadComponent) expect(await (r.loadComponent as () => Promise<unknown>)()).withContext(r.path!).toBeTruthy();
  });
});
