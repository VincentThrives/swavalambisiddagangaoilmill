export interface Variant {
  id: number;
  size: string;
  litres: number;
  price: number;
  mrp: number;
  inStock: boolean;
  imageUrl: string | null;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  nameKn: string | null;
  tagline: string | null;
  description: string | null;
  bestFor: string | null;
  imageUrl: string | null;
  accent: string | null;
  badge: string | null;
  sortOrder: number;
  active: boolean;
  benefits: string[];
  variants: Variant[];
}

export type OrderStatus = 'AWAITING_PAYMENT' | 'PLACED' | 'CONFIRMED' | 'PACKED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';

/** What the server returns at checkout: the saved order plus how to start payment. */
export type Gateway = 'PHONEPE' | 'RAZORPAY';

/**
 * What the customer picks at checkout. Google Pay is not a separate gateway in India: it is UPI,
 * so it runs through Razorpay with the Google Pay app opened directly (QR code on a computer).
 */
export type PayOption = 'PHONEPE' | 'GOOGLE_PAY' | 'RAZORPAY';

export const PAY_OPTIONS: Record<PayOption, { name: string; icon: string; brand?: 'phonepe' | 'googlepay'; blurb: string; gateway: Gateway; upiApp?: string }> = {
  PHONEPE: { name: 'PhonePe', icon: '📱', brand: 'phonepe', blurb: 'PhonePe app, any UPI app, or a card', gateway: 'PHONEPE' },
  GOOGLE_PAY: { name: 'Google Pay', icon: '🟢', brand: 'googlepay', blurb: 'Opens GPay on your phone, or scan a QR code', gateway: 'RAZORPAY', upiApp: 'google_pay' },
  RAZORPAY: { name: 'Cards & more', icon: '💳', blurb: 'Debit/credit card, net banking, wallets, other UPI', gateway: 'RAZORPAY' },
};

/** Options the customer can pick, given the gateways the server has keys for (preferred first). */
export function payOptionsFor(gateways: Gateway[]): PayOption[] {
  const out: PayOption[] = [];
  if (gateways.includes('PHONEPE')) out.push('PHONEPE');
  if (gateways.includes('RAZORPAY')) out.push('GOOGLE_PAY', 'RAZORPAY');
  return out;
}

export interface CheckoutResponse {
  order: Order;
  payment: {
    gateway: Gateway;
    mock: boolean;
    keyId: string | null;           // Razorpay only
    razorpayOrderId: string | null; // Razorpay only
    redirectUrl: string | null;     // PhonePe only
    amount: number; // paise
    currency: string;
    name: string;
    contact: string;
    email: string | null;
  };
}

export interface OrderItem {
  id: number;
  variantId: number;
  productName: string;
  size: string;
  imageUrl: string | null;
  unitPrice: number;
  unitMrp: number;
  qty: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNo: string;
  customerName: string;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  pincode: string | null;
  fulfilment: 'DELIVERY' | 'PICKUP';
  notes: string | null;
  status: OrderStatus;
  paymentStatus: 'PENDING' | 'PAID';
  gateway: Gateway | null;
  paymentRef: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  savings: number;
  createdAt: string;
  updatedAt: string;
  /** When each step was reached; steps that were skipped, and older orders, have no time. */
  statusTimes?: Partial<Record<OrderStatus, string>> | null;
  items: OrderItem[];
  /** When the automatic review request went out (null = not sent). */
  reviewAskedWhatsapp?: string | null;
  reviewAskedSms?: string | null;
}

export interface ShopSettings {
  freeDeliveryAbove: number;
  deliveryFee: number;
  whatsapp: string;
  phone: string;
  onlinePayments: boolean;
  /** Configured gateways, preferred first. */
  gateways: Gateway[];
  /** Customers may add photos to reviews (the super admin's switch). */
  reviewPhotos: boolean;
  /** The chat and voice assistant shows on the shop (the super admin's switch). */
  assistant: boolean;
}

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'HIDDEN';

/** An approved review, as every visitor sees it. */
export interface PublicReview {
  id: number; rating: number; comment: string | null; reply: string | null;
  name: string; city: string | null; size: string | null; createdAt: string; photos: string[];
}
export interface ProductReviews {
  average: number; count: number;
  /** stars[0] = number of 1-star reviews … stars[4] = 5-star. */
  stars: number[];
  reviews: PublicReview[];
}
export interface ProductRating { productId: number; average: number; count: number; }
/** An oil in a delivered order; status is null until it is reviewed. */
export interface Reviewable {
  productId: number; productName: string; size: string; imageUrl: string | null; rating: number | null; status: ReviewStatus | null;
}
/** A review as the mill sees it. */
export interface AdminReview {
  id: number; orderNo: string; productId: number; productName: string; size: string; customerName: string; phone: string; city: string | null;
  rating: number; comment: string | null; reply: string | null; photos: string[]; status: ReviewStatus; createdAt: string;
}
export interface ShopOptions { reviewPhotos: boolean; reviewWhatsapp: boolean; reviewSms: boolean; whatsappReady: boolean; smsReady: boolean; assistant: boolean; }

/** A question the shop assistant could not answer. */
export interface MissedQuestion { text: string; times: number; lastAsked: string; }

export interface Enquiry {
  id: number;
  name: string;
  phone: string;
  kind: string;
  message: string;
  handled: boolean;
  createdAt: string;
}

export const STATUS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'PLACED', label: 'Order placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export const SHOP = {
  name: 'Swavalambi Siddaganga Oil Mill',
  address: 'Near Small City Club Road, Sira Gate, TUDA Layout, Tumakuru, Karnataka 572106',
  phone: '09972565174',
  phoneIntl: '919972565174',
  email: 'support@swavalambisiddagangaoilmill.com',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Siddaganga+Oil+Mill+Sira+Gate+Tumakuru',
  logo: 'https://www.swavalambisiddagangaoilmill.com/logo.webp',
  instagram: 'https://www.instagram.com/chandankunnala/',
  facebook: 'https://www.facebook.com/people/Chandan-kunnala/100063971027090/',
  youtube: 'https://www.youtube.com/@rastradevige7097',
};

export function payMethodLabel(m: string | null): string {
  switch (m) {
    case 'upi': return 'UPI';
    case 'card': return 'Card';
    case 'netbanking': return 'Net banking';
    case 'wallet': return 'Wallet';
    case 'emi': return 'EMI';
    case 'test': return 'Test payment';
    default: return 'Online';
  }
}

export function waLink(text: string): string {
  return `https://wa.me/${SHOP.phoneIntl}?text=${encodeURIComponent(text)}`;
}

/** A mill admin login, as the super admin sees it. */
export interface StaffUser {
  id: number;
  username: string;
  name: string;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}
