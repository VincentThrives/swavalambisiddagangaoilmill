import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService, StaffSession, adminGuard, authInterceptor, superGuard } from './auth.service';
import { AccountService, customerGuard } from './account.service';
import { clearStorage } from '../../testing/fixtures';

const ADMIN: StaffSession = { token: 'staff-token', username: 'ravi', name: 'Ravi', role: 'ADMIN' };
const SUPER: StaffSession = { token: 'super-token', username: 'superadmin', name: 'Owner', role: 'SUPER_ADMIN' };

describe('Staff and customer auth', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let router: Router;

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  }

  /** Log a customer in without hitting the server (AccountService refreshes the profile on start). */
  function customerLoggedIn() {
    localStorage.setItem('sso-user-token', 'cust-token');
    localStorage.setItem('sso-user', JSON.stringify({ id: 5, name: 'Lakshmi Devi', phone: '9845012345', email: null }));
  }

  beforeEach(() => clearStorage());
  afterEach(() => { ctrl?.verify(); clearStorage(); });

  const auth = () => TestBed.inject(AuthService);
  const bearer = (url: string) => ctrl.expectOne(url).request.headers.get('Authorization');
  const run = (guard: typeof adminGuard) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url: '/account' } as RouterStateSnapshot));

  it('sends the staff token only to admin and super admin APIs', () => {
    customerLoggedIn();
    setup();
    ctrl.match('/api/me').forEach(r => r.flush({}));  // profile refresh on start
    auth().set(ADMIN);

    http.get('/api/admin/orders').subscribe();
    expect(bearer('/api/admin/orders')).toBe('Bearer staff-token');

    http.get('/api/superadmin/admins').subscribe();
    expect(bearer('/api/superadmin/admins')).toBe('Bearer staff-token');

    http.get('/api/me/orders').subscribe();
    expect(bearer('/api/me/orders')).toBe('Bearer cust-token');
  });

  it('never sends a token to the login endpoints', () => {
    setup();
    auth().set(SUPER);
    http.post('/api/admin/login', {}).subscribe();
    expect(bearer('/api/admin/login')).toBeNull();
    http.post('/api/superadmin/login', {}).subscribe();
    expect(bearer('/api/superadmin/login')).toBeNull();
  });

  it('sends no token for a guest shopper', () => {
    setup();
    http.get('/api/products').subscribe();
    expect(bearer('/api/products')).toBeNull();
  });

  it('on a staff 401, an admin is logged out and sent to /admin/login', () => {
    setup();
    auth().set(ADMIN);
    http.get('/api/admin/stats').subscribe({ error: () => {} });
    ctrl.expectOne('/api/admin/stats').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth().session()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('on a staff 401, the super admin goes back to the hidden /superadmin page', () => {
    setup();
    auth().set(SUPER);
    http.get('/api/admin/stats').subscribe({ error: () => {} });
    ctrl.expectOne('/api/admin/stats').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(router.navigate).toHaveBeenCalledWith(['/superadmin']);
  });

  it('on a customer 401, the customer is logged out and asked to log in again', () => {
    customerLoggedIn();
    setup();
    ctrl.match('/api/me').forEach(r => r.flush({}));
    http.get('/api/me/orders').subscribe({ error: () => {} });
    ctrl.expectOne('/api/me/orders').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(AccountService).loggedIn()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], jasmine.objectContaining({ queryParams: jasmine.any(Object) }));
  });

  it('keeps the staff session for this browser tab only', () => {
    setup();
    auth().set(ADMIN);
    expect(JSON.parse(sessionStorage.getItem('sso-admin-session')!).username).toBe('ravi');
    expect(localStorage.getItem('sso-admin-session')).toBeNull();
    auth().logout();
    expect(sessionStorage.getItem('sso-admin-session')).toBeNull();
  });

  describe('guards', () => {
    it('adminGuard lets any staff in and sends everyone else to /admin/login', () => {
      setup();
      expect((run(adminGuard) as UrlTree).toString()).toBe('/admin/login');
      auth().set(ADMIN);
      expect(run(adminGuard)).toBeTrue();
    });

    it('superGuard lets only the super admin in; a normal admin is sent to /superadmin', () => {
      setup();
      auth().set(ADMIN);
      expect((run(superGuard) as UrlTree).toString()).toBe('/superadmin');
      auth().set(SUPER);
      expect(run(superGuard)).toBeTrue();
      expect(auth().loginPath()).toBe('/superadmin');
    });

    it('customerGuard sends guests to /login and remembers where they were going', () => {
      setup();
      expect((run(customerGuard) as UrlTree).toString()).toBe('/login?next=%2Faccount');
    });
  });
});
