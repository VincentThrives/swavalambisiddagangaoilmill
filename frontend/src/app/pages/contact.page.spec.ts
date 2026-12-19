import { ContactPage } from './contact.page';
import { clearStorage, page } from '../../testing/fixtures';

describe('ContactPage', () => {
  beforeEach(clearStorage);

  it('needs name, mobile and message, then sends the enquiry', () => {
    const t = page(ContactPage);
    t.page.send();
    expect(t.page.error()).toBeTruthy();
    t.http.expectNone('/api/enquiries');
    Object.assign(t.page, { name: 'Hotel Mayura', phone: '9845012345', message: '20 cans a month' });
    t.page.send();
    t.http.expectOne('/api/enquiries').flush({ ok: true });
    expect(t.text()).toContain('Hotel');
    expect(t.el.querySelector('.done')).not.toBeNull();
  });

  it('keeps what was typed when the server refuses it', () => {
    const t = page(ContactPage);
    Object.assign(t.page, { name: 'A', phone: '12', message: 'Hi' });
    t.page.send();
    t.fail('/api/enquiries', 400, 'Enter a valid 10-digit mobile number');
    expect(t.text()).toContain('valid 10-digit');
    expect(t.page.message).toBe('Hi');
  });
});
