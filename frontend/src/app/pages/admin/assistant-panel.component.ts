import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { MissedQuestion } from '../../core/models';

/** What customers asked the shop assistant that it could not answer, and the super admin's on/off switch. */
@Component({
  selector: 'app-assistant-panel',
  standalone: true,
  imports: [DatePipe],
  template: `
    @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }

    @if (auth.isSuper() && on() !== null) {
      <section class="card sw" [class.on]="on()">
        <span class="ic" aria-hidden="true">💬</span>
        <div><b id="asw">Chat and voice assistant</b>
          <p>{{ on() ? 'Customers see "Ask us" above the WhatsApp button. It is free to run.' : 'Customers see only the WhatsApp button.' }}</p></div>
        <button type="button" role="switch" [attr.aria-checked]="on()" aria-labelledby="asw" [disabled]="saving()" (click)="flip()"><i></i></button>
      </section>
    }

    <div class="head"><h3>Questions it could not answer</h3>
      <p>Phone numbers and emails are hidden. Each question is deleted 30 days after it was last asked.</p></div>

    @if (loaded() && !questions().length) {
      <div class="card empty"><b>Nothing here</b><p>When a customer asks something the assistant does not know, it shows up here.</p></div>
    }
    <div class="list">
      @for (q of questions(); track q.text) {
        <div class="card q">
          <span class="n" [attr.aria-label]="'Asked ' + q.times + ' times'">{{ q.times }}×</span>
          <div><b>{{ q.text }}</b><small>Last asked {{ q.lastAsked | date: 'd MMM, h:mm a' }}</small></div>
          <button type="button" class="btn btn-ghost" (click)="done(q)" [attr.aria-label]="'Remove: ' + q.text">Remove</button>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: grid; gap: 16px; }
    .sw { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 18px; border: 1.5px solid var(--line); }
    .sw.on { border-color: var(--green-600); background: #f4f9f5; }
    .ic { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; background: var(--sand); font-size: 20px; }
    p { margin: 3px 0 0; font-size: 13.5px; color: var(--muted); }
    .sw button { width: 52px; height: 30px; border-radius: 999px; border: 0; padding: 3px; background: #cfc8b8; cursor: pointer; transition: background .2s; }
    .sw button i { display: block; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,.25); transition: transform .2s; }
    .sw button[aria-checked=true] { background: var(--ok); }
    .sw button[aria-checked=true] i { transform: translateX(22px); }
    .sw button:focus-visible { outline: 3px solid var(--gold-500); outline-offset: 2px; }
    h3 { font-size: 20px; color: var(--green-800); }
    .empty { padding: 30px; text-align: center; }
    .list { display: grid; gap: 10px; }
    .q { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 12px 16px; }
    .q b { overflow-wrap: anywhere; } .q small { display: block; color: var(--muted); font-size: 12.5px; margin-top: 2px; }
    .n { background: var(--gold-100); color: #7a5a14; font-weight: 800; border-radius: 999px; padding: 5px 11px; font-size: 13.5px; }
    .btn { height: 38px; font-size: 13.5px; }
  `],
})
export class AssistantPanelComponent implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  on = signal<boolean | null>(null);
  questions = signal<MissedQuestion[]>([]);
  loaded = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);
  private fail = (e: unknown) => { this.error.set(errorMessage(e)); this.saving.set(false); };

  ngOnInit() {
    this.api.missedQuestions().subscribe({ next: q => { this.questions.set(q); this.loaded.set(true); }, error: this.fail });
    if (this.auth.isSuper()) this.api.shopOptions().subscribe({ next: o => this.on.set(o.assistant), error: this.fail });
  }

  flip() {
    this.saving.set(true);
    this.error.set(null);
    this.api.changeShopOptions({ assistant: !this.on() }).subscribe({ next: o => { this.on.set(o.assistant); this.saving.set(false); }, error: this.fail });
  }

  done(q: MissedQuestion) {
    this.error.set(null);
    this.api.deleteMissedQuestion(q.text).subscribe({ next: () => this.questions.update(l => l.filter(x => x.text !== q.text)), error: this.fail });
  }
}
