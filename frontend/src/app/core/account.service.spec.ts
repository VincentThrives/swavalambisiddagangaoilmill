import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AccountService } from './account.service';
import { ApiService, errorMessage } from './api.service';
import { authInterceptor } from './auth.service';
import { CUSTOMER, catalogue, clearStorage, logInCustomer } from '../../testing/fixtures';

describe('AccountService and ApiService', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    clearStorage();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(clearStorage);

  it('refreshes the profile when the site opens', async () => {
    logInCustomer();
    const account = TestBed.inject(AccountService);
    await Promise.resolve();
    const req = http.expectOne('/api/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer cust-token');
    req.flush({ ...CUSTOMER, name: 'Lakshmi R' });
    expect(account.user()!.name).toBe('Lakshmi R');
  });

  it('logs out when the login has expired', async () => {
    logInCustomer();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const account = TestBed.inject(AccountService);
    await Promise.resolve();
    http.expectOne('/api/me').flush({}, { status: 401, statusText: 'x' });
    expect(account.loggedIn()).toBeFalse();
    expect(localStorage.getItem('sso-user-token')).toBeNull();
    expect(navigate).not.toHaveBeenCalled(); // visitors can keep shopping
  });

  it('asks for the login again on private pages, even if the opening check logged out first', async () => {
    logInCustomer();
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const account = TestBed.inject(AccountService);
    account.orders().subscribe({ error: () => {} });
    await Promise.resolve();
    http.expectOne('/api/me').flush({}, { status: 401, statusText: 'x' });
    http.expectOne('/api/me/orders').flush({}, { status: 401, statusText: 'x' });
    expect(navigate).toHaveBeenCalledOnceWith(['/login'], { queryParams: { next: '/' } });
  });

  it('survives a damaged saved profile', () => {
    localStorage.setItem('sso-user', '{bad');
    expect(TestBed.inject(AccountService).firstName()).toBe('');
  });

  it('loads the oils once, but tries again after a failure or a price change', () => {
    const api = TestBed.inject(ApiService);
    api.loadProducts().subscribe({ error: () => {} });
    http.expectOne('/api/products').flush({}, { status: 500, statusText: 'x' });
    api.loadProducts().subscribe();
    api.loadProducts().subscribe();
    http.expectOne('/api/products').flush(catalogue());
    expect(api.products().length).toBe(6);
    api.updateProduct(1, {}).subscribe();
    http.expectOne('/api/admin/products/1').flush({});
    api.loadProducts().subscribe();
    http.expectOne('/api/products').flush([]);
  });

  it('turns errors into messages people can read', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('internet');
    expect(errorMessage(new HttpErrorResponse({ status: 409, error: { message: 'Sold out' } }))).toBe('Sold out');
    expect(errorMessage(new HttpErrorResponse({ status: 500 }))).toContain('Something went wrong');
    expect(errorMessage('x')).toContain('Something went wrong');
  });
});
