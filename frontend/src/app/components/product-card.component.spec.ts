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

  it('adds the chosen quantity to the cart', () => {
    render();
    button(/^\+$/).click();
    button(/^\+$/).click();
    fixture.detectChanges();
    button(/cart/i).click();
    fixture.detectChanges();
    expect(cart.qtyOf(11)).toBe(3);
    expect(text()).toContain('(3)');
  });

  it('"Buy now" adds the can and goes straight to checkout', () => {
    render();
    const nav = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    button(/buy now/i).click();
    expect(cart.qtyOf(11)).toBe(1);
    expect(nav).toHaveBeenCalledWith(['/checkout']);
  });

  it('"Buy now" takes the chosen quantity even when one can is already in the cart', () => {
    render();
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    cart.add(product(), product().variants[0]);
    button(/^\+$/).click();
    button(/^\+$/).click();
    button(/buy now/i).click();
    button(/buy now/i).click();
    expect(cart.qtyOf(11)).toBe(3);
  });

  it('disables buying when a size is sold out', () => {
    render(product({ variants: [variant({ inStock: false })] }));
    expect(button(/buy now/i).disabled).toBeTrue();
    expect(button(/cart/i).disabled).toBeTrue();
  });

  it('switches to Kannada when the visitor picks ಕನ್ನಡ', () => {
    render();
    TestBed.inject(I18nService).set('kn');
    fixture.detectChanges();
    expect(el.querySelector('h3')!.textContent).toContain('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ');
    expect(text()).toContain('Groundnut Oil');            // English name kept small for reference
    expect(text()).toContain('ಹೆಚ್ಚು ಮಾರಾಟ');             // badge
    const buttons = [...el.querySelectorAll('.cta button')].map(b => b.textContent!.trim());
    expect(buttons.every(b => /[ಀ-೿]/.test(b))).withContext(buttons.join(' | ')).toBeTrue();
  });
});
