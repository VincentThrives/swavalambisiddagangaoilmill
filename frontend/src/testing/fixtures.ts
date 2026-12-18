import { Product, Variant } from '../app/core/models';

/** Storage keys the app uses; tests wipe them so each spec starts clean. */
export function clearStorage() {
  ['sso-lang', 'sso-cart-v1', 'sso-user-token', 'sso-user', 'sso-customer-v1'].forEach(k => localStorage.removeItem(k));
  ['sso-admin-session', 'sso-last-order', 'sso-checkout-pending', 'sso-phonepe-pending'].forEach(k => sessionStorage.removeItem(k));
  document.documentElement.lang = 'en';
}

export function variant(over: Partial<Variant> = {}): Variant {
  return { id: 11, size: '5L', litres: 5, price: 1400, mrp: 2000, inStock: true, imageUrl: null, ...over };
}

export function product(over: Partial<Product> = {}): Product {
  return {
    id: 1, slug: 'groundnut-oil', name: 'Groundnut Oil', nameKn: 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ',
    tagline: 'The everyday hero of a Karnataka kitchen', description: 'Wood-pressed from hand-sorted groundnuts.',
    bestFor: 'Deep frying, tadka, palya, chutneys',
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/ss/products/g.jpg',
    accent: '#d9a441', badge: 'Best seller', sortOrder: 1, active: true,
    benefits: ['Rich in Vitamin E'],
    variants: [variant(), variant({ id: 12, size: '15L', litres: 15, price: 4200, mrp: 4459 })],
    ...over,
  };
}

/** The six oils the mill sells, enough for the home page and oil finder. */
export function catalogue(): Product[] {
  const rows: [string, string, string][] = [
    ['groundnut-oil', 'Groundnut Oil', 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ'],
    ['sunflower-oil', 'Sunflower Oil', 'ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ'],
    ['gingelly-sesame-oil', 'Gingelly / Sesame Oil', 'ಎಳ್ಳೆಣ್ಣೆ'],
    ['safflower-oil', 'Safflower Oil', 'ಕುಸುಬೆ ಎಣ್ಣೆ'],
    ['coconut-oil', 'Coconut Oil', 'ತೆಂಗಿನ ಎಣ್ಣೆ'],
    ['mustard-oil', 'Mustard Oil', 'ಸಾಸಿವೆ ಎಣ್ಣೆ'],
  ];
  return rows.map(([slug, name, nameKn], i) => product({
    id: i + 1, slug, name, nameKn, badge: i === 0 ? 'Best seller' : null, sortOrder: i,
    variants: [variant({ id: (i + 1) * 10 + 1 }), variant({ id: (i + 1) * 10 + 2, size: '15L', litres: 15, price: 4000 + i })],
  }));
}
