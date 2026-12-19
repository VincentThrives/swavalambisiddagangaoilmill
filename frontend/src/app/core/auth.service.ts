import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AccountService } from './account.service';

const KEY = 'sso-admin-session';

export type StaffRole = 'ADMIN' | 'SUPER_ADMIN';
export interface StaffSession { token: string; username: string; name: string; role: StaffRole; }

/** Mill admin / hidden super admin login, kept for this browser tab only. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly session = signal<StaffSession | null>(read());
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isSuper = computed(() => this.session()?.role === 'SUPER_ADMIN');
  /** Where to send this person when they log out or their session ends. */
  readonly loginPath = computed(() => (this.isSuper() ? '/superadmin' : '/admin/login'));

  set(s: StaffSession) {
    sessionStorage.setItem(KEY, JSON.stringify(s));
    this.session.set(s);
  }

  logout() {
    sessionStorage.removeItem(KEY);
    this.session.set(null);
  }
}

function read(): StaffSession | null {
  sessionStorage.removeItem('sso-admin-token'); // older format
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; }
}

const STAFF_API = /\/api\/(super)?admin\//;

/**
 * Admin and super admin calls carry the staff token. Other API calls carry the customer's token
 * when they are logged in, so their orders land in "My orders".
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const account = inject(AccountService);
  const router = inject(Router);
  const isStaff = STAFF_API.test(req.url);
  const isLogin = /\/(super)?admin\/login$/.test(req.url);
  const t = isStaff ? auth.token() : account.token();
  if (t && req.url.includes('/api/') && !isLogin) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${t}` } });
  }
  return next(req).pipe(catchError(err => {
    if (err.status === 401 && isStaff && !isLogin) {
      const back = auth.loginPath();
      auth.logout();
      router.navigate([back]);
    } else if (err.status === 401 && !isStaff && t && !req.url.includes('/auth/')) {
      // Customer session expired: log out and ask them to log in again. The profile refresh when the
      // site opens only logs out, so someone who came to look at the oils is not sent to a login page.
      account.logout();
      const openingCheck = req.method === 'GET' && req.url.endsWith('/me');
      if (!openingCheck && !router.url.startsWith('/login')) {
        router.navigate(['/login'], { queryParams: { next: router.url } });
      }
    }
    return throwError(() => err);
  }));
};

/** /admin: any staff login (admin or super admin). */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.token() ? true : inject(Router).createUrlTree(['/admin/login']);
};

/** /superadmin/dashboard: super admin only. Others are sent to the hidden login. */
export const superGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isSuper() ? true : inject(Router).createUrlTree(['/superadmin']);
};
