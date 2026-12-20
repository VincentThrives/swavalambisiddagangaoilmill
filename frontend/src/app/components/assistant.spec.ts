import { TestBed } from '@angular/core/testing';
import { catalogue, clearStorage, logInCustomer, order, page, unpaid } from '../../testing/fixtures';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { VoiceProblem, VoiceService } from '../core/voice.service';
import { AssistantPanelComponent } from '../pages/admin/assistant-panel.component';
import { AssistantComponent } from './assistant.component';

describe('Shop assistant window', () => {
  const w = window as any;
  const real = [w.SpeechRecognition, w.webkitSpeechRecognition];
  beforeEach(() => clearStorage());
  afterEach(() => { [w.SpeechRecognition, w.webkitSpeechRecognition] = real; clearStorage(); });

  function open(mic = false) {
    w.SpeechRecognition = undefined;
    w.webkitSpeechRecognition = mic ? class {} : undefined;
    const t = page(AssistantComponent, { open: true });
    t.http.expectOne('/api/products').flush(catalogue());
    return { ...t, ask: (q: string, spoken = false) => { t.page.ask(q, spoken); t.fixture.detectChanges(); }, last: () => t.page.msgs().at(-1)! };
  }
  const fill = (t: ReturnType<typeof open>, name: string, value: string) => {
    const i = t.el.querySelector<HTMLInputElement>(`.form [name=${name}]`)!;
    i.value = value;
    i.dispatchEvent(new Event('input'));
  };
  const submit = (t: ReturnType<typeof open>) => { t.el.querySelector<HTMLFormElement>('.form')!.dispatchEvent(new Event('submit')); t.fixture.detectChanges(); };

  it('a tapped suggestion shows prices, and Add puts the oil in the cart', () => {
    const t = open();
    t.click("Today's prices");
    expect(t.el.querySelectorAll('article').length).toBe(6);
    t.el.querySelector<HTMLButtonElement>('article .size button')!.click();
    expect(TestBed.inject(CartService).lines()[0].slug).toBe('groundnut-oil');
    expect(t.text()).toContain('Add1');
    expect(t.text()).toContain('Cart total');
  });

  it('adds by asking, and goes to the cart', () => {
    const t = open();
    let closed = 0;
    t.page.closed.subscribe(() => closed++);
    t.ask('add 2 cans of 5 litre coconut oil');
    const cart = TestBed.inject(CartService);
    expect(cart.lines().map(l => [l.slug, l.size, l.qty])).toEqual([['coconut-oil', '5L', 2]]);
    t.click('Open cart');
    expect(cart.drawerOpen()).toBeTrue();
    expect(closed).toBe(1);
  });

  it('finds an order only with both the number and the mobile', async () => {
    const t = open();
    t.ask('track my order');
    await t.settle();
    submit(t);
    expect(t.text()).toContain('enter the order number');
    fill(t, 'no', 'sso-261220-1234');
    fill(t, 'phone', '123');
    submit(t);
    expect(t.text()).toContain('10-digit');
    fill(t, 'phone', '+91 98450 12345');
    submit(t);
    const find = () => t.http.expectOne(r => r.url === '/api/orders/SSO-261220-1234' && r.params.get('phone') === '9845012345');
    find().flush({ message: 'x' }, { status: 404, statusText: 'x' });
    expect(t.text()).toContain('No order matches');
    submit(t);
    find().flush(order({ orderNo: 'SSO-261220-1234', status: 'PACKED' }));
    expect(t.last().say).toBe('Order SSO-261220-1234: Packed.');
    t.fixture.detectChanges();
    expect(t.el.querySelector('.form')).toBeNull();
    expect(t.el.querySelector('.more')!.getAttribute('href')).toBe('/track?no=SSO-261220-1234');
  });

  it('order number and mobile in two messages are put together', () => {
    const t = open();
    t.ask('SSO-261220-1234');
    t.ask('98450 12345');
    t.http.expectOne(r => r.url === '/api/orders/SSO-261220-1234').flush(unpaid({ orderNo: 'SSO-261220-1234' }));
    expect(t.last().say).toContain('not paid yet');
  });

  it('a logged-in customer sees the latest order at once', () => {
    logInCustomer();
    const t = open();
    t.ask('where is my order');
    t.http.expectOne('/api/me/orders').flush([order({ status: 'OUT_FOR_DELIVERY' }), order({ orderNo: 'SSO-0' })]);
    expect(t.last().say).toBe('This is your latest order. Order SSO-1: Out for delivery.');
  });

  it('sends a bulk request to the mill, and keeps it when that fails', async () => {
    const t = open();
    t.ask('I need 60 cans for my hotel');
    await t.settle();
    submit(t);
    expect(t.text()).toContain('fill in every box');
    fill(t, 'name', 'Hotel Asha');
    fill(t, 'phone', '9845012345');
    submit(t);
    t.fail('/api/enquiries', 500, 'x');
    expect(t.text()).toContain('could not reach');
    submit(t);
    const req = t.http.expectOne('/api/enquiries');
    expect(req.request.body).toEqual({ name: 'Hotel Asha', phone: '9845012345', kind: 'Bulk / wholesale order', message: 'I need 60 cans for my hotel' });
    req.flush({ ok: true });
    expect(t.text()).toContain('will call you');
    expect(t.el.querySelector('.form')).toBeNull();
  });

  it('a question it does not know goes to WhatsApp and to the mill\'s list', () => {
    const t = open();
    t.ask('do you sell soap');
    expect(t.http.expectOne('/api/assistant/missed').request.body).toEqual({ text: 'do you sell soap' });
    expect(decodeURIComponent(t.el.querySelector<HTMLAnchorElement>('.wa')!.href)).toContain('do you sell soap');
  });

  it('works in Kannada, and changes the website when asked', () => {
    const t = open();
    t.ask('ಕನ್ನಡ');
    expect(TestBed.inject(I18nService).lang()).toBe('kn');
    expect(t.text()).toContain('ಗಾಣವನ್ನು ಕೇಳಿ');
    t.click('ಇಂದಿನ ಬೆಲೆ');
    expect(t.text()).toContain('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
    t.click('EN');
    expect(t.text()).toContain('Ask the mill');
  });

  it('every suggestion is understood, in both languages', () => {
    const t = open();
    for (const l of ['en', 'kn'] as const) {
      t.page.setLang(l);
      for (const tip of t.page.tx().tips) t.ask(tip);
    }
    t.http.expectNone('/api/assistant/missed');
    expect(t.page.msgs().filter(m => m.missed).length).toBe(0);
  });

  it('without a mic it is a plain chat', () => {
    const t = open();
    expect(t.el.querySelector('[aria-label=Speak]')).toBeNull();
    expect(t.text()).not.toContain('recordings');
    t.page.ask('   ');
    expect(t.page.msgs().length).toBe(0);
  });

  it('listens in the website\'s language, and reads the answer aloud only for a spoken question', () => {
    const t = open(true);
    const voice = TestBed.inject(VoiceService);
    spyOn(voice, 'canListen').and.returnValue(true);
    const speak = spyOn(voice, 'speak').and.returnValue(true);
    const listen = spyOn(voice, 'listen').and.callFake((_l, done) => done('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೆಲೆ'));
    t.ask('groundnut price');
    expect(speak).not.toHaveBeenCalled();
    t.page.setLang('kn');
    t.fixture.detectChanges();
    t.el.querySelector<HTMLButtonElement>('.type .mic')!.click();
    expect(listen.calls.mostRecent().args[0]).toBe('kn');
    expect(speak).toHaveBeenCalledOnceWith('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೆಲೆ: 5 ಲೀಟರ್ ಗೆ 1400 ರೂಪಾಯಿ ಮತ್ತು 15 ಲೀಟರ್ ಗೆ 4000 ರೂಪಾಯಿ.', 'kn');
    voice.setAloud(false);
    t.ask('ಇಂದಿನ ಬೆಲೆ', true);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('explains every mic problem, and says once that a voice is missing', () => {
    const t = open(true);
    const voice = TestBed.inject(VoiceService);
    let why: VoiceProblem = 'blocked';
    spyOn(voice, 'listen').and.callFake((_l, _d, problem) => problem(why));
    for (const [p, words] of [['blocked', 'mic is blocked'], ['language', 'cannot listen'], ['silent', 'did not hear'], ['noMic', 'No mic'], ['failed', 'did not work']] as const) {
      why = p;
      t.page.speak();
      expect(t.text()).toContain(words);
    }
    spyOn(voice, 'speak').and.returnValue(false);
    t.ask('hello', true);
    expect(t.text()).toContain('no voice for this language');
    t.ask('hello', true);
    expect(t.text()).not.toContain('no voice for this language');
  });

  it('closing it stops the mic and the voice', () => {
    const t = open();
    const voice = TestBed.inject(VoiceService);
    const cancel = spyOn(voice, 'cancel'), hush = spyOn(voice, 'hush');
    t.fixture.componentRef.setInput('open', false);
    t.fixture.detectChanges();
    expect(cancel).toHaveBeenCalled();
    expect(hush).toHaveBeenCalled();
    expect(t.el.querySelector('.box')).toBeNull();
  });
});

describe('Assistant tab in the dashboard', () => {
  beforeEach(() => clearStorage());
  afterEach(() => clearStorage());
  const Q = [{ text: 'do you sell ghee', times: 3, lastAsked: '2026-12-20T10:00:00Z' }, { text: 'soap', times: 1, lastAsked: '2026-12-20T10:00:00Z' }];
  const options = (assistant: boolean) => ({ reviewPhotos: false, reviewWhatsapp: false, reviewSms: false, whatsappReady: false, smsReady: false, assistant });

  it('lists unanswered questions and removes one', () => {
    const t = page(AssistantPanelComponent);
    t.http.expectNone('/api/superadmin/options');
    t.http.expectOne('/api/admin/assistant/missed').flush(Q);
    expect(t.text()).toContain('3×do you sell ghee');
    expect(t.el.querySelector('[role=switch]')).toBeNull();
    t.click('Remove');
    const req = t.http.expectOne(r => r.method === 'DELETE');
    expect(req.request.params.get('text')).toBe('do you sell ghee');
    req.flush(null);
    expect(t.text()).not.toContain('ghee');
  });

  it('only the super admin can turn it off', () => {
    sessionStorage.setItem('sso-admin-session', JSON.stringify({ token: 't', username: 'o', name: 'Owner', role: 'SUPER_ADMIN' }));
    const t = page(AssistantPanelComponent);
    t.http.expectOne('/api/admin/assistant/missed').flush([]);
    t.http.expectOne('/api/superadmin/options').flush(options(true));
    expect(t.text()).toContain('Nothing here');
    const sw = () => t.el.querySelector<HTMLButtonElement>('[role=switch]')!;
    sw().click();
    const req = t.http.expectOne('/api/superadmin/options');
    expect(req.request.body).toEqual({ assistant: false });
    req.flush(options(false));
    expect(t.text()).toContain('only the WhatsApp button');
    sw().click();
    t.fail('/api/superadmin/options', 500, 'Server is busy');
    expect(t.text()).toContain('Server is busy');
    expect(sw().getAttribute('aria-checked')).toBe('false');
  });
});
