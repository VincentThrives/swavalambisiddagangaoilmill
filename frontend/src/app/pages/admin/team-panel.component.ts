import { DatePipe, UpperCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { StaffUser } from '../../core/models';

/** Super admin only: create, turn off, reset and remove admin logins. */
@Component({
  selector: 'app-team-panel',
  standalone: true,
  imports: [FormsModule, DatePipe, UpperCasePipe],
  template: `
    <section class="team">
      <div class="head">
        <div>
          <h2>Admin logins</h2>
          <p>Admins sign in at <b>/admin/login</b> and can manage orders, prices, stock and enquiries. Only you can add or remove them.</p>
        </div>
        @if (!adding()) { <button class="btn btn-primary" (click)="startAdd()">＋ Add admin</button> }
      </div>

      @if (msg()) { <div class="alert" [class.alert-ok]="msg()!.ok" [class.alert-err]="!msg()!.ok">{{ msg()!.text }}</div> }

      @if (adding()) {
        <form class="card form" (ngSubmit)="create()" novalidate>
          <h3>New admin</h3>
          <div class="grid">
            <div class="field"><label for="tn">Name</label><input id="tn" class="input" name="tn" [(ngModel)]="draft.name" placeholder="e.g. Ravi (counter)"></div>
            <div class="field"><label for="tu">Username</label><input id="tu" class="input" name="tu" [(ngModel)]="draft.username" autocomplete="off" placeholder="e.g. ravi"></div>
            <div class="field"><label for="tp">Password</label>
              <div class="pw"><input id="tp" class="input" name="tp" [(ngModel)]="draft.password" autocomplete="new-password"><button type="button" (click)="draft.password = suggest()">Suggest</button></div>
              <small>At least 8 characters. Share it with them privately.</small>
            </div>
          </div>
          <div class="actions">
            <button class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Creating…' : 'Create admin' }}</button>
            <button type="button" class="btn btn-ghost" (click)="adding.set(false)">Cancel</button>
          </div>
        </form>
      }

      <div class="card list">
        @for (a of admins(); track a.id) {
          <div class="row" [class.off]="!a.active">
            <div class="avatar">{{ a.name[0] | uppercase }}</div>
            <div class="who">
              <b>{{ a.name }}</b>
              <small>&#64;{{ a.username }} · added {{ a.createdAt | date: 'd MMM y' }} · {{ a.lastLoginAt ? 'last login ' + (a.lastLoginAt | date: 'd MMM, h:mm a') : 'never logged in' }}</small>
            </div>
            <span class="state" [class.on]="a.active">{{ a.active ? 'Active' : 'Turned off' }}</span>
            <div class="btns">
              <button (click)="toggle(a)">{{ a.active ? 'Turn off' : 'Turn on' }}</button>
              <button (click)="reset(a)">Reset password</button>
              <button class="del" (click)="remove(a)">Remove</button>
            </div>
          </div>
        } @empty {
          <p class="empty">No admin logins yet. Add one so your staff can manage orders.</p>
        }
      </div>
    </section>
  `,
  styles: [`
    .team { display: grid; gap: 14px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    h2 { font-size: 22px; color: var(--green-800); }
    .head p { color: var(--muted); font-size: 14px; max-width: 620px; }
    .form { padding: 18px; display: grid; gap: 14px; }
    .form h3 { font-size: 18px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .field small { color: var(--muted); font-size: 12px; }
    .pw { display: flex; }
    .pw .input { border-radius: 12px 0 0 12px; }
    .pw button { border: 1.5px solid var(--line); border-left: 0; background: #fff; border-radius: 0 12px 12px 0; padding: 0 12px; font: 600 13px var(--sans); color: var(--green-600); cursor: pointer; }
    .actions { display: flex; gap: 10px; }
    .list { padding: 4px 0; }
    .row { display: grid; grid-template-columns: 40px 1fr auto auto; gap: 12px; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--line); }
    .row:last-child { border-bottom: 0; }
    .row.off { opacity: .6; }
    .avatar { width: 40px; height: 40px; border-radius: 50%; background: var(--green-100); color: var(--green-700); display: grid; place-items: center; font-weight: 700; }
    .who { display: grid; min-width: 0; }
    .who small { color: var(--muted); font-size: 12.5px; }
    .state { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: #fbe9e5; color: var(--red); }
    .state.on { background: var(--green-100); color: var(--ok); }
    .btns { display: flex; gap: 12px; }
    .btns button { border: 0; background: none; padding: 0; font: 600 13px var(--sans); color: var(--green-600); cursor: pointer; white-space: nowrap; }
    .btns .del { color: var(--red); }
    .empty { padding: 20px; color: var(--muted); text-align: center; }
    @media (max-width: 760px) {
      .grid { grid-template-columns: 1fr; }
      .row { grid-template-columns: 40px 1fr auto; }
      .btns { grid-column: 2 / -1; flex-wrap: wrap; }
    }
  `],
})
export class TeamPanelComponent implements OnInit {
  private api = inject(ApiService);
  admins = signal<StaffUser[]>([]);
  adding = signal(false);
  busy = signal(false);
  msg = signal<{ ok: boolean; text: string } | null>(null);
  draft = { name: '', username: '', password: '' };

  ngOnInit() { this.load(); }

  private load() {
    this.api.admins().subscribe({ next: a => this.admins.set(a), error: e => this.flash(false, errorMessage(e)) });
  }

  startAdd() {
    this.draft = { name: '', username: '', password: this.suggest() };
    this.adding.set(true);
  }

  /** A random, readable 12-character password. */
  suggest(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes, b => chars[b % chars.length]).join('');
  }

  create() {
    const d = this.draft;
    if (!d.name.trim() || !/^[A-Za-z0-9._-]{3,40}$/.test(d.username.trim()) || d.password.length < 8) {
      return this.flash(false, 'Enter a name, a username (3+ letters or numbers) and a password of at least 8 characters.');
    }
    this.busy.set(true);
    this.api.createAdmin({ name: d.name.trim(), username: d.username.trim(), password: d.password }).subscribe({
      next: a => {
        this.busy.set(false);
        this.adding.set(false);
        this.load();
        this.flash(true, `Admin "${a.username}" created. Share the username and password with them privately.`);
      },
      error: e => { this.busy.set(false); this.flash(false, errorMessage(e)); },
    });
  }

  toggle(a: StaffUser) {
    if (a.active && !confirm(`Turn off ${a.name}'s login? They will be signed out right away.`)) return;
    this.api.updateAdmin(a.id, { active: !a.active }).subscribe({
      next: () => { this.load(); this.flash(true, a.active ? `${a.name} can no longer log in.` : `${a.name} can log in again.`); },
      error: e => this.flash(false, errorMessage(e)),
    });
  }

  reset(a: StaffUser) {
    const pw = prompt(`New password for ${a.name} (at least 8 characters).\nThey will be signed out everywhere.`, this.suggest());
    if (pw === null) return;
    if (pw.length < 8) return this.flash(false, 'Password must be at least 8 characters.');
    this.api.resetAdminPassword(a.id, pw).subscribe({
      next: () => this.flash(true, `Password for ${a.name} changed. Share it with them privately.`),
      error: e => this.flash(false, errorMessage(e)),
    });
  }

  remove(a: StaffUser) {
    if (!confirm(`Remove ${a.name} (@${a.username})? This cannot be undone.`)) return;
    this.api.deleteAdmin(a.id).subscribe({
      next: () => { this.load(); this.flash(true, `${a.name} was removed.`); },
      error: e => this.flash(false, errorMessage(e)),
    });
  }

  private flash(ok: boolean, text: string) { this.msg.set({ ok, text }); }
}
