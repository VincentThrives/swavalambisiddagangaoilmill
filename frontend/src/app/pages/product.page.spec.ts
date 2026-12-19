import { TestBed } from '@angular/core/testing';
import { ProductPage } from './product.page';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { Product } from '../core/models';
import { catalogue, clearStorage, page, product, variant } from '../../testing/fixtures';

describe('ProductPage', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  function open(p: Product = product()) {
    const t = page(ProductPage, { slug: p.slug });
    t.http.expectOne('/api/products').flush(catalogue());
    t.http.expectOne('/api/products/' + p.slug).flush(p);
    t.fixture.detectChanges();
    return { ...t, cart: TestBed.inject(CartService) };
  }

  it('shows the oil with its price, discount, uses and other oils', () => {
    const t = open();
    expect(t.el.querySelector('h1')!.textContent).toContain('Groundnut Oil');
    expect(t.text()).toContain('₹1,400');
    expect(t.text()).toContain('30%');
    expect(t.el.querySelectorAll('.uses span').length).toBe(4);
    expect(t.page.others().map(o => o.slug)).not.toContain('groundnut-oil');
    expect(document.title).toContain('Groundnut Oil');
  });

  it('picking 15L changes the price and what goes in the cart', () => {
    const t = open();
    t.click(/15L can/);
    expect(t.el.querySelector('.price-box')!.textContent).toContain('₹4,200');
    t.page.qty.set(2);
    t.click('Add to cart');
    expect(t.cart.qtyOf(12)).toBe(2);
    expect(t.cart.drawerOpen()).toBeTrue();
  });

  it('"Buy now" does not add the can twice', () => {
    const t = open();
    t.click(/Buy now/);
    t.click(/Buy now/);
    expect(t.cart.qtyOf(11)).toBe(1);
    expect(t.navigate).toHaveBeenCalledWith(['/checkout']);
  });

  it('"Buy now" takes the quantity on the page, not an old one in the cart', () => {
    const t = open();
    t.cart.add(product(), product().variants[0], 1);
    t.page.qty.set(3);
    t.click(/Buy now/);
    expect(t.cart.qtyOf(11)).toBe(3);
  });

  it('opens on a size that is in stock, and a sold-out oil cannot be bought', () => {
    expect(open(product({ variants: [variant({ inStock: false }), variant({ id: 12, size: '15L' })] })).page.variant()!.id).toBe(12);
    TestBed.resetTestingModule();
    const t = open(product({ variants: [variant({ inStock: false })] }));
    expect(t.el.querySelector<HTMLButtonElement>('.buy .btn-primary')!.disabled).toBeTrue();
  });

  it('switches to Kannada', () => {
    const t = open();
    TestBed.inject(I18nService).set('kn');
    expect(t.text()).toContain('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
  });

  it('a wrong address shows "not found", and the message goes away on the next oil', () => {
    const t = page(ProductPage, { slug: 'nope' });
    t.http.expectOne('/api/products').flush(catalogue());
    t.fail('/api/products/nope', 404, 'Product not found');
    expect(t.text()).toContain('Product not found');
    t.fixture.componentRef.setInput('slug', 'groundnut-oil');
    t.fixture.detectChanges();
    t.http.expectOne('/api/products/groundnut-oil').flush(product());
    expect(t.text()).not.toContain('Product not found');
  });

  it('a slow answer for the previous oil never replaces the current one', () => {
    const t = page(ProductPage, { slug: 'coconut-oil' });
    t.http.expectOne('/api/products').flush(catalogue());
    const slow = t.http.expectOne('/api/products/coconut-oil');
    t.fixture.componentRef.setInput('slug', 'groundnut-oil');
    t.fixture.detectChanges();
    t.http.expectOne('/api/products/groundnut-oil').flush(product());
    if (!slow.cancelled) slow.flush(product({ slug: 'coconut-oil', name: 'Coconut Oil' }));
    t.fixture.detectChanges();
    expect(t.el.querySelector('h1')!.textContent).toContain('Groundnut Oil');
  });
});
