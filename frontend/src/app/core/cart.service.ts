import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { I18nService } from './i18n.service';
import { Product, Variant } from './models';

export interface CartLine {
  variantId: number;
  slug: string;
  name: string;
  nameKn: string | null;
  size: string;
  price: number;
  mrp: number;
  imageUrl: string | null;
  qty: number;
}

const KEY = 'sso-cart-v1';
export const FREE_DELIVERY_ABOVE = 2500;
export const DELIVERY_FEE = 99;

@Injectable({ providedIn: 'root' })
export class CartService {
  private i18n = inject(I18nService);
  readonly lines = signal<CartLine[]>(this.restore());
  readonly drawerOpen = signal(false);
  /** Short-lived message for the "added" toast. */
  readonly toast = signal<string | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly count = computed(() => this.lines().reduce((s, l) => s + l.qty, 0));
  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + l.price * l.qty, 0));
  readonly mrpTotal = computed(() => this.lines().reduce((s, l) => s + Math.max(l.mrp, l.price) * l.qty, 0));
  readonly savings = computed(() => this.mrpTotal() - this.subtotal());
  readonly litres = computed(() =>
    this.lines().reduce((s, l) => s + (parseFloat(l.size) || 0) * l.qty, 0));
  readonly toFreeDelivery = computed(() => Math.max(0, FREE_DELIVERY_ABOVE - this.subtotal()));

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.lines())));
  }

  qtyOf(variantId: number): number {
    return this.lines().find(l => l.variantId === variantId)?.qty ?? 0;
  }

  add(p: Product, v: Variant, qty = 1, openDrawer = false) {
    const lines = [...this.lines()];
    const i = lines.findIndex(l => l.variantId === v.id);
    if (i >= 0) {
      lines[i] = { ...lines[i], qty: Math.min(50, lines[i].qty + qty), price: v.price, mrp: v.mrp };
    } else {
      lines.push({
        variantId: v.id, slug: p.slug, name: p.name, nameKn: p.nameKn, size: v.size,
        price: v.price, mrp: v.mrp, imageUrl: v.imageUrl ?? p.imageUrl, qty: Math.min(50, qty),
      });
    }
    this.lines.set(lines);
    this.flash(this.i18n.isKn()
      ? `${p.nameKn || p.name} ${v.size} ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ`
      : `${p.name} ${v.size} added to cart`);
    if (openDrawer) this.drawerOpen.set(true);
  }

  setQty(variantId: number, qty: number) {
    if (qty <= 0) return this.remove(variantId);
    this.lines.update(ls => ls.map(l => l.variantId === variantId ? { ...l, qty: Math.min(50, qty) } : l));
  }

  remove(variantId: number) {
    this.lines.update(ls => ls.filter(l => l.variantId !== variantId));
  }

  clear() { this.lines.set([]); }

  /** The cart as last saved, also by another page or tab. */
  reload() { this.lines.set(this.restore()); }

  /** Keep cart prices in step with the latest catalogue. */
  syncPrices(products: Product[]) {
    const byId = new Map<number, Variant>();
    products.forEach(p => p.variants.forEach(v => byId.set(v.id, v)));
    this.lines.update(ls => ls
      .filter(l => byId.has(l.variantId))
      .map(l => ({ ...l, price: byId.get(l.variantId)!.price, mrp: byId.get(l.variantId)!.mrp })));
  }

  deliveryFee(pickup: boolean): number {
    if (pickup || this.subtotal() === 0 || this.subtotal() >= FREE_DELIVERY_ABOVE) return 0;
    return DELIVERY_FEE;
  }

  private flash(msg: string) {
    this.toast.set(msg);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 2200);
  }

  private restore(): CartLine[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}
