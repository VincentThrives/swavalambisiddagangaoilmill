import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { SHOP } from '../../core/models';

/**
 * Staff login. At /admin/login it signs in mill admins.
 * At /superadmin (hidden, never linked) it signs in the super admin: route data { superMode: true }.
 */
@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="bg" [class.owner]="superMode()">
      <form class="card box" (ngSubmit)="login()">
        <img [src]="shop.logo" alt="" width="64" height="64">
        <h1>{{ superMode() ? 'Owner login' : 'Mill login' }}</h1>
        <p>{{ superMode() ? 'Full control: orders, prices, stock and admin logins.' : 'Manage orders, prices and stock.' }}</p>
        <div class="field"><label for="u">Username</label><input id="u" class="input" name="u" [(ngModel)]="username" autocomplete="username"></div>
        <div class="field"><label for="p">Password</label><input id="p" class="input" type="password" name="p" [(ngModel)]="password" autocomplete="current-password"></div>
        @if (error()) { <div class="alert alert-err">{{ error() }}</div> }
        <button class="btn btn-primary btn-lg btn-block" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
        <a routerLink="/" class="back">← Back to shop</a>
      </form>
    </div>
  `,
  styles: [`
    .bg { min-height: 100vh; display: grid; place-items: center; background: radial-gradient(120% 120% at 80% 0%, var(--green-600), var(--green-900)); padding: 20px; }
    .bg.owner { background: radial-gradient(120% 120% at 80% 0%, #3a3424, #14120c); }
    .box { width: min(400px, 100%); padding: 32px; display: grid; gap: 14px; text-align: center; }
    .box img { margin: 0 auto; border-radius: 50%; }
    h1 { font-size: 28px; color: var(--green-800); }
    p { color: var(--muted); margin-top: -8px; }
    .field { text-align: left; }
    .back { color: var(--muted); font-size: 14px; }
  `],
})
export class AdminLoginPage implements OnInit, OnDestroy {
  /** From route data: true on the hidden /superadmin page. */
  superMode = input(false);
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private meta = inject(Meta);
  shop = SHOP;
  username = '';
  password = '';
  busy = signal(false);
  error = signal<string | null>(null);

  ngOnInit() {
    // Keep staff pages out of search engines.
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    if (this.superMode() && this.auth.isSuper()) this.router.navigate(['/superadmin/dashboard'], { replaceUrl: true });
  }

  ngOnDestroy() {
    this.meta.removeTag('name="robots"');
  }

  login() {
    this.busy.set(true);
    this.error.set(null);
    const req = this.superMode() ? this.api.superLogin(this.username, this.password) : this.api.login(this.username, this.password);
    req.subscribe({
      next: s => {
        this.auth.set(s);
        this.router.navigate([s.role === 'SUPER_ADMIN' ? '/superadmin/dashboard' : '/admin'], { replaceUrl: true }); // back skips the login page
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
