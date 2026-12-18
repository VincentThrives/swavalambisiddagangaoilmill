import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CartService, DELIVERY_FEE, FREE_DELIVERY_ABOVE } from './cart.service';
import { I18nService } from './i18n.service';
import { clearStorage, product, variant } from '../../testing/fixtures';

describe('CartService', () => {
  let cart: CartService;
  const p = product();
  const v5 = p.variants[0];   // 5L ₹1,400 (MRP ₹2,000)
  const v15 = p.variants[1];  // 15L ₹4,200 (MRP ₹4,459)

  beforeEach(() => {
    clearStorage();
    cart = TestBed.inject(CartService);
  });
  afterEach(() => clearStorage());

  it('starts empty', () => {
    expect(cart.count()).toBe(0);
    expect(cart.subtotal()).toBe(0);
    expect(cart.deliveryFee(false)).toBe(0);
  });

  it('adds a line and merges repeat adds of the same size', () => {
    cart.add(p, v5);
    cart.add(p, v5, 2);
    expect(cart.lines().length).toBe(1);
    expect(cart.qtyOf(v5.id)).toBe(3);
    expect(cart.count()).toBe(3);
  });

  it('keeps different sizes as separate lines', () => {
    cart.add(p, v5);
    cart.add(p, v15);
    expect(cart.lines().length).toBe(2);
    expect(cart.subtotal()).toBe(1400 + 4200);
    expect(cart.litres()).toBe(20);
  });

  it('never allows more than 50 cans of one size', () => {
    cart.add(p, v5, 49);
    cart.add(p, v5, 5);
    expect(cart.qtyOf(v5.id)).toBe(50);
    cart.setQty(v5.id, 120);
    expect(cart.qtyOf(v5.id)).toBe(50);
  });

  it('setQty(0) removes the line', () => {
    cart.add(p, v5, 2);
    cart.setQty(v5.id, 0);
    expect(cart.lines()).toEqual([]);
  });

  it('works out savings against MRP', () => {
    cart.add(p, v5, 2);
    expect(cart.mrpTotal()).toBe(4000);
    expect(cart.savings()).toBe(1200);
  });

  describe('delivery', () => {
    it(`charges ₹${DELIVERY_FEE} below ₹${FREE_DELIVERY_ABOVE}`, () => {
      cart.add(p, v5); // ₹1,400
      expect(cart.deliveryFee(false)).toBe(DELIVERY_FEE);
      expect(cart.toFreeDelivery()).toBe(FREE_DELIVERY_ABOVE - 1400);
    });

    it(`is free at ₹${FREE_DELIVERY_ABOVE} and above`, () => {
      cart.add(p, variant({ id: 99, price: FREE_DELIVERY_ABOVE }));
      expect(cart.deliveryFee(false)).toBe(0);
      expect(cart.toFreeDelivery()).toBe(0);
    });
  });

  it('saves the cart so it survives a page reload', () => {
    cart.add(p, v5, 2);
    TestBed.flushEffects();
    const saved = JSON.parse(localStorage.getItem('sso-cart-v1')!);
    expect(saved[0].qty).toBe(2);

    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).qtyOf(v5.id)).toBe(2);
  });

  it('recovers from a corrupted saved cart', () => {
    localStorage.setItem('sso-cart-v1', '{not json');
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartService).lines()).toEqual([]);
  });

  it('syncPrices() updates prices and drops sizes no longer sold', () => {
    cart.add(p, v5);
    cart.add(p, v15);
    cart.syncPrices([product({ variants: [variant({ price: 1500, mrp: 2100 })] })]);
    expect(cart.lines().length).toBe(1);
    expect(cart.lines()[0].price).toBe(1500);
  });

  it('shows the "added" toast in the visitor\'s language, then hides it', fakeAsync(() => {
    cart.add(p, v5);
    expect(cart.toast()).toBe('Groundnut Oil 5L added to cart');

    TestBed.inject(I18nService).set('kn');
    cart.add(p, v5);
    expect(cart.toast()).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ 5L ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ');

    tick(2300);
    expect(cart.toast()).toBeNull();
  }));
});
