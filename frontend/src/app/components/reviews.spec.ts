import { OrderReviewsComponent } from './order-reviews.component';
import { OrderViewComponent } from './order-view.component';
import { ProductCardComponent } from './product-card.component';
import { ProductReviewsComponent } from './product-reviews.component';
import { ReviewsPanelComponent, StaffPhotoComponent } from '../pages/admin/reviews-panel.component';
import { shrinkPhoto } from '../core/photo';
import { ApiService } from '../core/api.service';
import { TestBed } from '@angular/core/testing';
import { AdminReview, PublicReview, Reviewable } from '../core/models';
import { clearStorage, order, page, product } from '../../testing/fixtures';

beforeEach(clearStorage);
afterEach(clearStorage);

async function photoFile(w = 2000, h = 1000, name = 'a.png') {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d')!.fillRect(0, 0, w / 2, h);
  return new File([await new Promise<Blob>(r => c.toBlob(b => r(b!)))], name, { type: 'image/png' });
}

describe('shrinkPhoto', () => {
  it('makes a small JPEG and keeps the shape', async () => {
    const url = await shrinkPhoto(await photoFile());
    expect(url).toMatch(/^data:image\/jpeg;base64,/);
    const img = new Image();
    img.src = url;
    await img.decode();
    expect([img.naturalWidth, img.naturalHeight]).toEqual([1280, 640]);
  });

  it('refuses a file that is not a photo', async () => {
    await expectAsync(shrinkPhoto(new File(['hello'], 'x.jpg', { type: 'image/jpeg' }))).toBeRejected();
  });
});

describe('Rating an oil from a delivered order', () => {
  const item: Reviewable = { productId: 1, productName: 'Groundnut Oil', size: '5L', imageUrl: null, rating: null, status: null };
  const LIST = '/api/orders/SSO-1/reviews?phone=9845012345';

  function open(reviewPhotos: boolean) {
    const t = page(OrderReviewsComponent, { order: order({ status: 'DELIVERED' }) });
    t.http.expectOne(LIST).flush([item]);
    t.http.expectOne('/api/settings').flush({ reviewPhotos });
    t.click('Rate this oil');
    return t;
  }

  it('is offered only once the order is delivered', () => {
    const t = page(OrderViewComponent, { order: order({ status: 'PACKED' }) });
    t.http.expectNone(LIST);
    t.fixture.componentRef.setInput('order', order({ status: 'DELIVERED' }));
    t.fixture.detectChanges();
    t.http.expectOne(LIST).flush([item]);
    expect(t.text()).toContain('How was your oil?');
    // .rv is the site-wide scroll-in animation: it starts invisible, so it must not be used here.
    const box = t.el.querySelector('app-order-reviews section')!;
    expect(box.classList).not.toContain('rv');
    expect(getComputedStyle(box).opacity).toBe('1');
  });

  it('needs stars, then sends the review and says thank you', async () => {
    const t = open(false);
    t.click('Send review');
    expect(t.text()).toContain('Please tap a star');
    t.el.querySelectorAll<HTMLInputElement>('input[type=radio]')[3].click();
    t.page.comment = ' Lovely aroma ';
    t.click('Send review');
    const req = t.http.expectOne('/api/orders/SSO-1/reviews');
    expect(req.request.body).toEqual({ phone: '9845012345', productId: 1, rating: 4, comment: 'Lovely aroma', photos: [] });
    req.flush({ ...item, rating: 4, status: 'PENDING' });
    expect(t.text()).toContain('once the mill has checked it');
    expect(t.el.querySelector('form')).toBeNull();
  });

  it('has no photo button while the super admin keeps photos off', () => {
    expect(open(false).el.querySelector('input[type=file]')).toBeNull();
  });

  it('adds up to three photos when photos are on, and can remove one', async () => {
    const t = open(true);
    const files = new DataTransfer();
    for (let i = 1; i <= 4; i++) files.items.add(await photoFile(20 * i, 20));
    await t.page.addPhotos({ target: { files: files.files, value: '' } } as unknown as Event);
    t.fixture.detectChanges();
    expect(t.page.photos().length).toBe(3);
    expect(t.el.querySelector('input[type=file]')).toBeNull();
    t.el.querySelector<HTMLButtonElement>('.ph button')!.click();
    t.fixture.detectChanges();
    expect(t.page.photos().length).toBe(2);
    expect(t.el.querySelector('input[type=file]')).not.toBeNull();
  });

  it('explains a file that is not a photo, and keeps the good one', async () => {
    const t = open(true);
    const files = new DataTransfer();
    files.items.add(new File(['hello'], 'x.jpg', { type: 'image/jpeg' }));
    files.items.add(await photoFile(20, 20));
    await t.page.addPhotos({ target: { files: files.files, value: '' } } as unknown as Event);
    expect(t.text()).toContain('could not be opened');
    expect(t.page.photos().length).toBe(1);
  });

  it('sends the photos, and only once when tapped twice', async () => {
    const t = open(true);
    const files = new DataTransfer();
    files.items.add(await photoFile(20, 20));
    await t.page.addPhotos({ target: { files: files.files, value: '' } } as unknown as Event);
    t.page.rating.set(5);
    t.page.send(item);
    t.page.send(item);
    const req = t.http.expectOne('/api/orders/SSO-1/reviews');
    expect(req.request.body.photos.length).toBe(1);
  });

  it('shows nothing extra when the reviews cannot be loaded', () => {
    const t = page(OrderReviewsComponent, { order: order({ status: 'DELIVERED' }) });
    t.fail(LIST, 500, 'down');
    expect(t.text()).toBe('');
  });

  it('keeps what was typed when the server refuses', () => {
    const t = open(false);
    t.page.rating.set(5);
    t.page.comment = 'Good';
    t.click('Send review');
    t.fail('/api/orders/SSO-1/reviews', 409, 'You have already reviewed this oil. Thank you!');
    expect(t.text()).toContain('already reviewed');
    expect(t.page.comment).toBe('Good');
  });
});

describe('Reviews on the oil page', () => {
  const review = (id: number, over: Partial<PublicReview> = {}): PublicReview =>
    ({ id, rating: 5, comment: 'Review ' + id, reply: null, name: 'Lakshmi', city: 'Tumakuru', size: '5L', createdAt: '2026-12-18T10:00:00Z', photos: [], ...over });

  it('shows the average, the bars, photos and the reply', () => {
    const t = page(ProductReviewsComponent, { slug: 'groundnut-oil' });
    t.http.expectOne('/api/products/groundnut-oil/reviews').flush({
      average: 4.5, count: 8, stars: [0, 0, 0, 4, 4],
      reviews: [review(1, { reply: 'Thank you!', photos: ['abc'] }), ...[2, 3, 4, 5, 6, 7, 8].map(i => review(i))],
    });
    expect(t.text()).toContain('4.5');
    expect(t.text()).toContain('8 reviews');
    expect(t.text()).toContain('From the millThank you!');
    expect(t.el.querySelector<HTMLImageElement>('.pics img')!.getAttribute('src')).toBe('/api/reviews/photos/abc');
    expect(t.el.querySelector<HTMLElement>('.bars em')!.style.width).toBe('50%');
    expect(t.el.querySelectorAll('article').length).toBe(6);
    t.click('Show more reviews');
    expect(t.el.querySelectorAll('article').length).toBe(8);
  });

  it('opens a photo large and closes it again', () => {
    const t = page(ProductReviewsComponent, { slug: 'groundnut-oil' });
    t.http.expectOne('/api/products/groundnut-oil/reviews').flush({ average: 5, count: 1, stars: [0, 0, 0, 0, 1], reviews: [review(1, { photos: ['abc'] })] });
    expect(t.text()).toContain('1 review');
    expect(t.text()).not.toContain('1 reviews');
    t.el.querySelector<HTMLButtonElement>('.pics button')!.click();
    t.fixture.detectChanges();
    const box = t.el.querySelector('dialog')!;
    expect(box.open).toBeTrue();
    expect(box.querySelector('img')!.getAttribute('src')).toBe('/api/reviews/photos/abc');
    box.click();
    expect(box.open).toBeFalse();
  });

  it('never shows the last oil\'s reviews on the next oil', () => {
    const t = page(ProductReviewsComponent, { slug: 'groundnut-oil' });
    t.http.expectOne('/api/products/groundnut-oil/reviews').flush({ average: 5, count: 1, stars: [0, 0, 0, 0, 1], reviews: [review(1)] });
    t.fixture.componentRef.setInput('slug', 'coconut-oil');
    t.fixture.detectChanges();
    expect(t.text()).not.toContain('Review 1');
    t.fail('/api/products/coconut-oil/reviews', 500, 'down');
    expect(t.text()).toBe('');
  });

  it('asks for the card stars once per visit', () => {
    const t = page(ProductReviewsComponent, { slug: 'x' });
    const api = TestBed.inject(ApiService);
    api.loadRatings();
    api.loadRatings();
    t.http.expectOne('/api/reviews/ratings').flush([{ productId: 4, average: 4.8, count: 12 }]);
    expect(api.ratings()[4].count).toBe(12);
  });

  it('says so honestly when there are none', () => {
    const t = page(ProductReviewsComponent, { slug: 'groundnut-oil' });
    t.http.expectOne('/api/products/groundnut-oil/reviews').flush({ average: 0, count: 0, stars: [0, 0, 0, 0, 0], reviews: [] });
    expect(t.text()).toContain('No reviews yet');
    expect(t.el.querySelector('article')).toBeNull();
  });

  it('puts stars on the card only from the third review', () => {
    const t = page(ProductCardComponent, { product: product(), rating: { productId: 1, average: 5, count: 2 } });
    expect(t.el.querySelector('.rating')).toBeNull();
    t.fixture.componentRef.setInput('rating', { productId: 1, average: 4.7, count: 3 });
    t.fixture.detectChanges();
    expect(t.el.querySelector('.rating')!.textContent!.replace(/\s+/g, ' ')).toContain('4.7 (3)');
  });
});

describe('Reviews in the dashboard', () => {
  afterEach(() => sessionStorage.removeItem('sso-admin-session'));
  const review = (over: Partial<AdminReview> = {}): AdminReview => ({
    id: 1, orderNo: 'SSO-1', productId: 1, productName: 'Groundnut Oil', size: '5L', customerName: 'Lakshmi Devi', phone: '9845012345', city: 'Tumakuru',
    rating: 5, comment: 'Lovely', reply: null, photos: [], status: 'PENDING', createdAt: '2026-12-18T10:00:00Z', ...over,
  });
  const OFF = { reviewPhotos: false, reviewWhatsapp: false, reviewSms: false, whatsappReady: true, smsReady: false, assistant: true };

  function open(isSuper: boolean) {
    const t = page(ReviewsPanelComponent);
    (t.page as unknown as { auth: unknown }).auth = { isSuper: () => isSuper };
    t.http.expectOne('/api/admin/reviews').flush([review(), review({ id: 2, status: 'APPROVED', comment: 'Old one' })]);
    if (isSuper) t.page.options.set(OFF);
    t.fixture.detectChanges();
    return t;
  }

  it('shows waiting reviews first; approving moves one to the shop', () => {
    const t = open(false);
    let told = 0;
    t.page.changed.subscribe(() => told++);
    expect(t.el.querySelectorAll('article').length).toBe(1);
    t.click('✓ Approve');
    const req = t.http.expectOne('/api/admin/reviews/1');
    expect(req.request.body).toEqual({ status: 'APPROVED' });
    req.flush(review({ status: 'APPROVED' }));
    expect(t.text()).toContain('No reviews are waiting');
    expect(t.text()).toContain('On the shop (2)');
    expect(told).toBe(1);
  });

  it('saves a public reply', () => {
    const t = open(false);
    t.click('Reply');
    t.page.text = 'Thank you!';
    t.click('Save reply');
    const req = t.http.expectOne('/api/admin/reviews/1');
    expect(req.request.body).toEqual({ reply: 'Thank you!' });
    req.flush(review({ reply: 'Thank you!' }));
    expect(t.text()).toContain('Your reply Thank you!');
  });

  it('deletes a photo only after a yes', () => {
    const t = open(false);
    const yes = spyOn(window, 'confirm').and.returnValue(false);
    const r = review({ photos: ['p1', 'p2'] });
    t.page.removePhoto(r, 'p1');
    t.http.expectNone('/api/admin/reviews/1/photos/p1');
    yes.and.returnValue(true);
    t.page.removePhoto(r, 'p1');
    const req = t.http.expectOne('/api/admin/reviews/1/photos/p1');
    expect(req.request.method).toBe('DELETE');
    req.flush(review({ photos: ['p2'] }));
    expect(t.page.reviews()[0].photos).toEqual(['p2']);
  });

  it('loads a waiting photo with the staff login and frees it afterwards', () => {
    const t = page(StaffPhotoComponent, { id: 'p1' });
    expect(t.el.querySelector('img')).toBeNull();
    t.http.expectOne('/api/admin/reviews/photos/p1').flush(new Blob(['x'], { type: 'image/jpeg' }));
    t.fixture.detectChanges();
    const src = t.el.querySelector('img')!.src;
    expect(src).toMatch(/^blob:/);
    const free = spyOn(URL, 'revokeObjectURL').and.callThrough();
    t.fixture.destroy();
    expect(free).toHaveBeenCalledWith(src);
  });

  it('reads the switches from the server for the super admin, and says when that fails', () => {
    sessionStorage.setItem('sso-admin-session', JSON.stringify({ token: 't', username: 'o', name: 'Owner', role: 'SUPER_ADMIN' }));
    const t = page(ReviewsPanelComponent);
    t.http.expectOne('/api/superadmin/options').flush({ ...OFF, reviewWhatsapp: true });
    expect(t.el.querySelectorAll('[role=switch]').length).toBe(0);
    t.fixture.detectChanges();
    expect([...t.el.querySelectorAll('[role=switch]')].map(b => b.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    t.fail('/api/admin/reviews', 500, 'Server is busy');
    expect(t.text()).toContain('Server is busy');
  });

  it('hides the switches from mill admins', () => {
    expect(open(false).el.querySelector('[role=switch]')).toBeNull();
  });

  it('lets the super admin flip photos and WhatsApp, but not SMS before it is set up', () => {
    const t = open(true);
    const sw = () => [...t.el.querySelectorAll<HTMLButtonElement>('[role=switch]')];
    expect(sw().map(b => b.disabled)).toEqual([false, false, true]);
    expect(t.text()).toContain('Needs setup: an MSG91 account');
    sw()[0].click();
    const req = t.http.expectOne(r => r.method === 'PATCH' && r.url === '/api/superadmin/options');
    expect(req.request.body).toEqual({ reviewPhotos: true });
    req.flush({ ...OFF, reviewPhotos: true });
    t.fixture.detectChanges();
    expect(sw()[0].getAttribute('aria-checked')).toBe('true');
  });

  it('puts the switch back and explains when the change is refused', () => {
    const t = open(true);
    t.el.querySelectorAll<HTMLButtonElement>('[role=switch]')[1].click();
    t.fail('/api/superadmin/options', 409, 'WhatsApp is not set up yet.');
    expect(t.text()).toContain('WhatsApp is not set up yet.');
    expect(t.el.querySelectorAll('[role=switch]')[1].getAttribute('aria-checked')).toBe('false');
  });
});
