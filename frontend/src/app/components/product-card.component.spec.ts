import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ProductCardComponent } from './product-card.component';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { Product } from '../core/models';
import { clearStorage, product, variant } from '../../testing/fixtures';

describe('ProductCardComponent', () => {
  let fixture: ComponentFixture<ProductCardComponent>;
  let el: HTMLElement;
  let cart: CartService;

  function render(p: Product = product()) {
    fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentRef.setInput('product', p);
    fixture.detectChanges();
    el = fixture.nativeElement;
  }
  const text = () => el.textContent!.replace(/\s+/g, ' ');
  const button = (label: RegExp) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find(b => label.test(b.textContent!.trim()))!;

  beforeEach(() => {
    clearStorage();
    TestBed.configureTestingModule({ imports: [ProductCardComponent], providers: [provideRouter([])] });
    cart = TestBed.inject(CartService);
  });
  afterEach(() => clearStorage());

  it('shows the oil, its sizes, price and discount', () => {
    render();
    expect(el.querySelector('h3')!.textContent).toContain('Groundnut Oil');
    expect(text()).toContain('5L');
    expect(text()).toContain('15L');
    expect(text()).toContain('₹1,400');
    expect(text()).toContain('30%');          // 1400 vs MRP 2000
    expect(text()).toContain('₹280/L');       // per-litre price
  });

  it('switches price when another size is picked', () => {
    render();
    button(/^15L/).click();
    fixture.detectChanges();
    expect(el.querySelector('.price')!.textContent).toContain('₹4,200');
  });

  it('adds to the cart from the photo, then changes the quantity right there', () => {
    render();
    const photo = el.querySelector('.photo')!;
    photo.querySelector<HTMLButtonElement>('.add')!.click();
    fixture.detectChanges();
    expect(cart.qtyOf(11)).toBe(1);
    expect(photo.querySelector('.add')).toBeNull();
    button(/^\+$/).click();
    fixture.detectChanges();
    expect(photo.querySelector('.stepper span')!.textContent).toBe('2');
    button(/^−$/).click();
    button(/^−$/).click();
    fixture.detectChanges();
    expect(cart.count()).toBe(0);
    expect(photo.querySelector('.add')).not.toBeNull();
  });

  it('the photo button adds the size that is picked', () => {
    render();
    button(/^15L/).click();
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.add')!.click();
    expect(cart.qtyOf(12)).toBe(1);
    expect(cart.qtyOf(11)).toBe(0);
  });

  it('the cart button is outside the photo link, so tapping it never leaves the page', () => {
    render();
    expect(el.querySelector('a .on-photo')).toBeNull();
  });

  it('"Buy now" adds the can and goes straight to checkout', () => {
    render();
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    button(/buy now/i).click();
    expect(cart.qtyOf(11)).toBe(1);
    expect(nav).toHaveBeenCalledWith(['/checkout']);
  });

  it('"Buy now" keeps the quantity already in the cart', () => {
    render();
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    cart.add(product(), product().variants[0], 3);
    button(/buy now/i).click();
    expect(cart.qtyOf(11)).toBe(3);
  });

  it('disables buying when a size is sold out', () => {
    render(product({ variants: [variant({ inStock: false })] }));
    expect(button(/buy now/i).disabled).toBeTrue();
    expect(el.querySelector<HTMLButtonElement>('.add')!.disabled).toBeTrue();
    expect(el.querySelector('.add')!.textContent).toContain('Sold out');
  });

  it('switches to Kannada when the visitor picks ಕನ್ನಡ', () => {
    render();
    TestBed.inject(I18nService).set('kn');
    fixture.detectChanges();
    expect(el.querySelector('h3')!.textContent).toContain('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
    expect(text()).toContain('Groundnut Oil');            // English name kept small for reference
    expect(text()).toContain('ಹೆಚ್ಚು ಮಾರಾಟ');             // badge
    const buttons = [...el.querySelectorAll('.add, .buy')].map(b => b.textContent!.trim());
    expect(buttons.every(b => /[ಀ-೿]/.test(b))).withContext(buttons.join(' | ')).toBeTrue();
  });
});
