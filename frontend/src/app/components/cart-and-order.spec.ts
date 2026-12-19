import { TestBed } from '@angular/core/testing';
import { CartDrawerComponent } from './cart-drawer.component';
import { OrderViewComponent } from './order-view.component';
import { OrderSuccessPage } from '../pages/order-success.page';
import { PolicyPage } from '../pages/policy.page';
import { CartService } from '../core/cart.service';
import { I18nService } from '../core/i18n.service';
import { POLICIES, POLICIES_KN } from '../core/policies';
import { clearStorage, order, page, product, unpaid } from '../../testing/fixtures';

beforeEach(clearStorage);
afterEach(clearStorage);

describe('CartDrawerComponent', () => {
  function open() {
    const t = page(CartDrawerComponent);
    const cart = TestBed.inject(CartService);
    cart.add(product(), product().variants[0], 1, true);
    t.fixture.detectChanges();
    return { ...t, cart };
  }

  it('shows how much more is needed for free delivery', () => {
    const t = open();
    expect(t.el.querySelector('.progress')!.textContent).toContain('₹1,100');
    expect(t.page.pct()).toBeCloseTo(56);
    t.cart.setQty(11, 5);
    expect(t.page.pct()).toBe(100);
  });

  it('+ and − change the quantity, and − on the last can removes it', () => {
    const t = open();
    t.click('+');
    expect(t.cart.qtyOf(11)).toBe(2);
    t.click('−');
    t.click('−');
    expect(t.cart.count()).toBe(0);
    expect(t.el.querySelector('.empty')).not.toBeNull();
  });

  it('closes with the Escape key', () => {
    const t = open();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(t.cart.drawerOpen()).toBeFalse();
  });
});

describe('OrderViewComponent', () => {
  it('paid: shows progress up to the current step and the payment', () => {
    const t = page(OrderViewComponent, { order: order({ status: 'PACKED' }) });
    expect(t.el.querySelectorAll('.timeline .done').length).toBe(3);
    expect(t.text()).toContain('T1');
    expect(t.text()).toContain('₹1,499');
  });

  it('unpaid and cancelled orders show no progress', () => {
    expect(page(OrderViewComponent, { order: unpaid() }).el.querySelector('.alert-pending')).not.toBeNull();
    TestBed.resetTestingModule();
    const t = page(OrderViewComponent, { order: order({ status: 'CANCELLED' }) });
    expect(t.el.querySelector('.timeline')).toBeNull();
    expect(t.text().toLowerCase()).toContain('refund');
  });
});

describe('OrderSuccessPage', () => {
  it('shows the order just placed, but never a different one', () => {
    sessionStorage.setItem('sso-last-order', JSON.stringify(order()));
    const t = page(OrderSuccessPage, { orderNo: 'SSO-1' });
    expect(t.text()).toContain('Lakshmi');
    expect(decodeURIComponent(t.page.waText())).toContain('SSO-1');
    TestBed.resetTestingModule();
    expect(page(OrderSuccessPage, { orderNo: 'SSO-2' }).page.order()).toBeNull();
  });
});

describe('PolicyPage', () => {
  it('has every policy in both languages with the same sections', () => {
    expect(POLICIES_KN.map(p => p.slug)).toEqual(POLICIES.map(p => p.slug));
    POLICIES.forEach((p, i) => expect(POLICIES_KN[i].sections.length).withContext(p.slug).toBe(p.sections.length));
  });

  it('opens each policy, follows the language, and handles a wrong link', () => {
    const t = page(PolicyPage, { page: 'refund' });
    expect(t.page.policy()).not.toBeNull();
    const en = t.page.policy()!.title;
    TestBed.inject(I18nService).set('kn');
    expect(t.text()).toContain(POLICIES_KN.find(p => p.slug === t.page.policy()!.slug)!.title);
    expect(t.el.querySelector('h1')!.textContent).not.toBe(en);
    t.fixture.componentRef.setInput('page', 'nope');
    expect(t.page.policy()).toBeNull();
  });
});
