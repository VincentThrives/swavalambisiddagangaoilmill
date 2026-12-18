import { CdnPipe } from '../core/cdn.pipe';
import { OilArtPipe } from '../core/oil-art';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { Product, SHOP, waLink } from '../core/models';
import { InrPipe } from '../core/inr.pipe';
import { ProductCardComponent } from '../components/product-card.component';
import { IconComponent } from '../components/icon.component';
import { CountUpDirective, RevealDirective } from '../core/reveal.directive';

import { I18nService } from '../core/i18n.service';

const SITE = 'https://www.swavalambisiddagangaoilmill.com';

type UseKey = 'fry' | 'daily' | 'pickle' | 'light' | 'coastal' | 'pooja';
interface Use { k: UseKey; i: string; slugs: string[] }
type UseText = Record<UseKey, { t: string; note: string }>;

const EN = {
  altBasavanna: 'Basavanna', altSwamiji: 'Dr Shivakumara Swamiji',
  h1a: 'Pure oil, pressed ', h1b: 'the old way.',
  heroP: 'Wood-pressed in Tumakuru from hand-picked seeds. No chemicals, no refining, nothing added. Straight from our mill to your kitchen.',
  chipReviews: '4.9 · 169+ Google reviews', chipDelivery: 'Free delivery above ₹2,500', chipPay: 'Secure UPI & card payment',
  seal: 'WOOD PRESSED · NO CHEMICALS · TUMAKURU · ',
  shopNow: 'Shop the oils', waShort: 'Order on WhatsApp',
  pills: ['Hand-picked seeds', 'Pressed fresh daily', '100% natural'],
  chooseOil: 'Choose your oil', chooseOilSub: 'Tap a size, set the quantity and order. Takes 30 seconds.',
  viewCards: '▦ Cards', viewQuick: '☰ Quick order', retry: 'Retry',
  qOil: 'Oil', qSize: 'Size', qPrice: 'Price', qQty: 'Qty in cart', soldOut: 'Sold out', add: '+ Add', cans: 'cans', checkout: 'Checkout →',
  waTitle: 'Prefer to order by chat?', waText: "Send us your list on WhatsApp and we'll confirm in minutes.",
  waMsg: 'Hello Siddaganga Oil Mill, I would like to order:\n- ', waBtn: 'Order on WhatsApp',
  promises: [
    { i: 'leaf', t: 'Wood pressed', d: 'Traditional chekku method' },
    { i: 'noflask', t: 'Zero chemicals', d: 'Never refined or bleached' },
    { i: 'badge', t: 'Batch numbered', d: 'Purity checked every lot' },
    { i: 'farm', t: 'Local farmers', d: 'Seeds from Karnataka farms' },
  ],
  finderEyebrow: 'Oil finder', finderTitle: 'Which oil for what?',
  finderSub: "Tell us what you're cooking. We'll show you the oil our customers in Tumakuru pick for it.",
  uses: {
    fry: { t: 'Deep frying', note: 'Groundnut oil handles high heat well, so bajjis, vadas and pooris come out crisp.' },
    daily: { t: 'Daily cooking', note: 'Everyday oils for palya, sambar, chitranna and rotis.' },
    pickle: { t: 'Pickles & podi', note: 'Bold, traditional flavour for uppinakai, podi and marinades.' },
    light: { t: 'Light cooking', note: 'Mild-tasting oils for lighter meals, salads and baking.' },
    coastal: { t: 'Coastal & sweets', note: 'Coconut oil for coastal curries, holige, payasa and festive sweets.' },
    pooja: { t: 'Deepam & oil bath', note: 'The traditional choice for lamps, Sunday oil baths and hair care.' },
  } as UseText,
  fromPre: 'from ', fromPost: '', inCartPre: '', inCartPost: ' in cart', addPre: 'Add ', addPost: '',
  storyAlt: 'Community gathering at the mill', founded: 'Founded in Tumakuru',
  storyEyebrow: 'Our story', storyTitle: "Traditional pressing, made for today's kitchen.",
  storyLead: 'Swavalambi Siddaganga Oil Mill began with a simple belief: edible oil should taste alive. We source clean seeds from farmers we know, press them slowly, let every batch settle naturally, and bottle only what we would serve our own families.',
  storyLead2a: "Inspired by Basavanna's ", storyLead2b: ' (work is worship) and the service of Dr Shivakumara Swamiji, the mill is built on honest work and fair prices.',
  ticks: ['No chemical refining or bleaching', 'Small-batch freshness, pressed daily', 'Traceable seeds from local farmers', 'No plastic where we can avoid it'],
  compareEyebrow: 'Why wood pressed', compareTitle: 'Not all oil is made the same.',
  compareUs: 'Our wood-pressed oil', compareThem: 'Typical refined oil',
  compare: [
    { k: 'How it is pressed', us: 'Slowly, in a wooden chekku', them: 'High-speed machines and chemical solvents' },
    { k: 'Heat', us: 'Low heat, so aroma and nutrients stay', them: 'Very high heat during refining' },
    { k: 'Cleaning', us: 'Settled and filtered naturally', them: 'Bleached and deodorised' },
    { k: 'Taste & smell', us: 'Natural colour and seed aroma', them: 'Flavour and smell stripped out' },
    { k: 'What is added', us: 'Nothing. Just the seed.', them: 'Often preservatives and additives' },
  ],
  processEyebrow: 'How we press', processTitle: 'Slow by design, pure by nature.',
  steps: [
    { n: '01', t: 'Seed selection', img: '/img/01-seed-selection.webp', d: 'Seeds are cleaned, sun-rested and sorted by hand.' },
    { n: '02', t: 'Slow grinding', img: '/img/02-slow-grinding.webp', d: 'Wooden pressing at low heat keeps nutrients and aroma alive.' },
    { n: '03', t: 'Natural filtering', img: '/img/03-natural-filtering.webp', d: 'Oil settles naturally. No chemicals, no bleaching.' },
    { n: '04', t: 'Fresh collection', img: '/img/04-oil-collection.webp', d: 'Small batches packed fresh and dispatched within 24 hours.' },
  ],
  nRating: 'Google rating', nReviews: 'Happy reviews', nOils: 'Pure oils pressed', nPure: 'Wood pressed, nothing added',
  howEyebrow: 'Ordering is easy', howTitle: 'Three taps to fresh oil.',
  how: [
    { n: '1', i: 'drop', t: 'Pick your oil', d: 'Choose 5L or 15L cans. Mix and match any oils.' },
    { n: '2', i: 'farm', t: 'Share your address', d: 'Just name, mobile and address. No account needed.' },
    { n: '3', i: 'shield', t: 'Pay securely online', d: 'PhonePe, Google Pay, UPI or card. We deliver to your door.' },
  ],
  galEyebrow: 'Inside the mill', galTitle: 'From seed to can, all under one roof.',
  revEyebrow: 'Customer notes', revTitle: 'Loved by Tumakuru kitchens.', revCount: '169+ Google reviews', revSource: 'Google review',
  faqEyebrow: 'FAQ', faqTitle: 'Good oil deserves clear answers.', faqSubA: 'Still unsure? Call us on ', faqSubB: ", we're happy to help.",
  faqs: [
    { q: 'Are these oils refined?', a: 'No. Every oil is wood pressed (chekku) at low temperature and naturally settled. We never use chemical solvents, bleaching or deodorising.' },
    { q: 'How do I place an order?', a: 'Pick your oil and size, tap "Buy now", enter your name, mobile number and address, and pay online. No login or OTP needed. Your order is confirmed as soon as payment succeeds.' },
    { q: 'How do I pay?', a: 'Pay online at checkout with PhonePe, Google Pay or any UPI app, or a debit/credit card, net banking or wallets. On a phone, PhonePe or Google Pay opens directly, so you just enter your UPI PIN. Payments are processed securely by PhonePe or Razorpay. We do not take cash on delivery.' },
    { q: 'What if my payment fails or money is debited twice?', a: 'If the payment fails, your order stays saved and you can retry from the Track order page. If money is debited but the order is not confirmed, it is confirmed automatically or refunded to your account by the payment gateway (PhonePe or Razorpay).' },
    { q: 'How much is delivery?', a: 'Delivery is free on orders above ₹2,500. Below that, a flat ₹99 delivery charge applies.' },
    { q: 'How should I store cold pressed oils?', a: 'Keep the can closed, away from direct sunlight and the stove. Natural sediment at the bottom is normal and a sign the oil is unrefined.' },
    { q: 'Can I use them for Indian cooking and deep frying?', a: 'Yes. Groundnut oil in particular has a high smoke point and is ideal for frying, tadka and everyday palyas.' },
    { q: 'Do you supply in bulk?', a: 'Yes, to hotels, messes, caterers and stores at wholesale prices. Use the bulk order form or call us.' },
  ],
  bulkEyebrow: 'Wholesale', bulkTitle: 'Running a hotel, mess or store?',
  bulkText: 'Special wholesale prices on bulk and repeat orders. Regular supply, fresh every week.',
  bulkPrice: 'Get bulk price', bulkCall: '📞 Call the mill',
};

const KN: typeof EN = {
  altBasavanna: 'ಬಸವಣ್ಣ', altSwamiji: 'ಡಾ. ಶಿವಕುಮಾರ ಸ್ವಾಮೀಜಿ',
  h1a: 'ಹಳೆಯ ಪದ್ಧತಿಯಲ್ಲಿ ತೆಗೆದ ', h1b: 'ಶುದ್ಧ ಎಣ್ಣೆ.',
  heroP: 'ಕೈಯಿಂದ ಆರಿಸಿದ ಬೀಜಗಳಿಂದ ತುಮಕೂರಿನಲ್ಲಿ ಮರದ ಗಾಣದಲ್ಲಿ ತೆಗೆದ ಎಣ್ಣೆ. ರಾಸಾಯನಿಕವಿಲ್ಲ, ರಿಫೈನ್ ಇಲ್ಲ, ಏನನ್ನೂ ಸೇರಿಸಿಲ್ಲ. ನೇರವಾಗಿ ನಮ್ಮ ಗಾಣದಿಂದ ನಿಮ್ಮ ಅಡುಗೆಮನೆಗೆ.',
  chipReviews: '4.9 · 169+ Google ವಿಮರ್ಶೆಗಳು', chipDelivery: '₹2,500 ಮೇಲ್ಪಟ್ಟ ಆರ್ಡರ್‌ಗೆ ಉಚಿತ ಡೆಲಿವರಿ', chipPay: 'ಸುರಕ್ಷಿತ UPI ಮತ್ತು ಕಾರ್ಡ್ ಪಾವತಿ',
  seal: 'ಮರದ ಗಾಣ · ರಾಸಾಯನಿಕ ರಹಿತ · ತುಮಕೂರು · ',
  shopNow: 'ಎಣ್ಣೆಗಳನ್ನು ನೋಡಿ', waShort: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್ ಆರ್ಡರ್',
  pills: ['ಕೈಯಾರೆ ಆರಿಸಿದ ಬೀಜ', 'ಪ್ರತಿದಿನ ತಾಜಾ', '100% ನೈಸರ್ಗಿಕ'],
  chooseOil: 'ನಿಮ್ಮ ಎಣ್ಣೆ ಆಯ್ಕೆಮಾಡಿ', chooseOilSub: 'ಅಳತೆ ಆರಿಸಿ, ಪ್ರಮಾಣ ಹಾಕಿ, ಆರ್ಡರ್ ಮಾಡಿ. 30 ಸೆಕೆಂಡು ಸಾಕು.',
  viewCards: '▦ ಕಾರ್ಡ್', viewQuick: '☰ ತ್ವರಿತ ಆರ್ಡರ್', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  qOil: 'ಎಣ್ಣೆ', qSize: 'ಅಳತೆ', qPrice: 'ಬೆಲೆ', qQty: 'ಕಾರ್ಟ್‌ನಲ್ಲಿ', soldOut: 'ಸ್ಟಾಕ್ ಇಲ್ಲ', add: '+ ಸೇರಿಸಿ', cans: 'ಕ್ಯಾನ್', checkout: 'ಚೆಕ್‌ಔಟ್ →',
  waTitle: 'ಚಾಟ್ ಮೂಲಕ ಆರ್ಡರ್ ಮಾಡಬೇಕೆ?', waText: 'ನಿಮ್ಮ ಪಟ್ಟಿಯನ್ನು ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ, ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ದೃಢಪಡಿಸುತ್ತೇವೆ.',
  waMsg: 'ನಮಸ್ಕಾರ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ, ನಾನು ಇವುಗಳನ್ನು ಆರ್ಡರ್ ಮಾಡಬೇಕು:\n- ', waBtn: 'ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ',
  promises: [
    { i: 'leaf', t: 'ಮರದ ಗಾಣದ ಎಣ್ಣೆ', d: 'ಸಾಂಪ್ರದಾಯಿಕ ಗಾಣದ ವಿಧಾನ' },
    { i: 'noflask', t: 'ರಾಸಾಯನಿಕ ಇಲ್ಲ', d: 'ರಿಫೈನ್ ಅಥವಾ ಬ್ಲೀಚ್ ಮಾಡುವುದಿಲ್ಲ' },
    { i: 'badge', t: 'ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ ಸಹಿತ', d: 'ಪ್ರತಿ ಬ್ಯಾಚ್‌ನ ಶುದ್ಧತೆ ಪರೀಕ್ಷೆ' },
    { i: 'farm', t: 'ಸ್ಥಳೀಯ ರೈತರು', d: 'ಕರ್ನಾಟಕದ ಹೊಲಗಳ ಬೀಜ' },
  ],
  finderEyebrow: 'ಎಣ್ಣೆ ಆಯ್ಕೆ ಸಹಾಯ', finderTitle: 'ಯಾವ ಅಡುಗೆಗೆ ಯಾವ ಎಣ್ಣೆ?',
  finderSub: 'ನೀವು ಏನು ಅಡುಗೆ ಮಾಡುತ್ತಿದ್ದೀರಿ ಎಂದು ಹೇಳಿ. ತುಮಕೂರಿನ ನಮ್ಮ ಗ್ರಾಹಕರು ಅದಕ್ಕೆ ಆರಿಸುವ ಎಣ್ಣೆಯನ್ನು ತೋರಿಸುತ್ತೇವೆ.',
  uses: {
    fry: { t: 'ಕರಿಯಲು', note: 'ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಹೆಚ್ಚಿನ ಉರಿ ತಾಳುತ್ತದೆ, ಹಾಗಾಗಿ ಬಜ್ಜಿ, ವಡೆ, ಪೂರಿ ಗರಿಗರಿಯಾಗಿ ಬರುತ್ತವೆ.' },
    daily: { t: 'ದಿನನಿತ್ಯದ ಅಡುಗೆ', note: 'ಪಲ್ಯ, ಸಾಂಬಾರ್, ಚಿತ್ರಾನ್ನ ಮತ್ತು ರೊಟ್ಟಿಗೆ ದಿನನಿತ್ಯದ ಎಣ್ಣೆಗಳು.' },
    pickle: { t: 'ಉಪ್ಪಿನಕಾಯಿ ಮತ್ತು ಪುಡಿ', note: 'ಉಪ್ಪಿನಕಾಯಿ, ಪುಡಿ ಮತ್ತು ಮ್ಯಾರಿನೇಡ್‌ಗೆ ಗಾಢವಾದ ಸಾಂಪ್ರದಾಯಿಕ ರುಚಿ.' },
    light: { t: 'ಹಗುರ ಅಡುಗೆ', note: 'ಹಗುರ ಊಟ, ಸಲಾಡ್ ಮತ್ತು ಬೇಕಿಂಗ್‌ಗೆ ಸೌಮ್ಯ ರುಚಿಯ ಎಣ್ಣೆಗಳು.' },
    coastal: { t: 'ಕರಾವಳಿ ಅಡುಗೆ ಮತ್ತು ಸಿಹಿ', note: 'ಕರಾವಳಿ ಸಾರು, ಹೋಳಿಗೆ, ಪಾಯಸ ಮತ್ತು ಹಬ್ಬದ ಸಿಹಿಗಳಿಗೆ ತೆಂಗಿನ ಎಣ್ಣೆ.' },
    pooja: { t: 'ದೀಪ ಮತ್ತು ಎಣ್ಣೆ ಸ್ನಾನ', note: 'ದೀಪ, ಭಾನುವಾರದ ಎಣ್ಣೆ ಸ್ನಾನ ಮತ್ತು ಕೂದಲ ಆರೈಕೆಗೆ ಸಾಂಪ್ರದಾಯಿಕ ಆಯ್ಕೆ.' },
  },
  fromPre: '', fromPost: ' ರಿಂದ', inCartPre: 'ಕಾರ್ಟ್‌ನಲ್ಲಿ ', inCartPost: '', addPre: '', addPost: ' ಸೇರಿಸಿ',
  storyAlt: 'ಗಾಣದಲ್ಲಿ ಸಮುದಾಯದ ಸಭೆ', founded: 'ತುಮಕೂರಿನಲ್ಲಿ ಸ್ಥಾಪನೆ',
  storyEyebrow: 'ನಮ್ಮ ಕಥೆ', storyTitle: 'ಸಾಂಪ್ರದಾಯಿಕ ಗಾಣ, ಇಂದಿನ ಅಡುಗೆಮನೆಗಾಗಿ.',
  storyLead: 'ಅಡುಗೆ ಎಣ್ಣೆಗೆ ಜೀವಂತ ರುಚಿ ಇರಬೇಕು ಎಂಬ ಸರಳ ನಂಬಿಕೆಯಿಂದ ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ ಆರಂಭವಾಯಿತು. ನಮಗೆ ಪರಿಚಯವಿರುವ ರೈತರಿಂದ ಸ್ವಚ್ಛ ಬೀಜ ತರುತ್ತೇವೆ, ನಿಧಾನವಾಗಿ ಗಾಣದಲ್ಲಿ ಅರೆಯುತ್ತೇವೆ, ಪ್ರತಿ ಬ್ಯಾಚ್ ಸಹಜವಾಗಿ ತಿಳಿಯಾಗಲು ಬಿಡುತ್ತೇವೆ, ಮತ್ತು ನಮ್ಮ ಮನೆಯವರಿಗೆ ಬಡಿಸುವಂಥ ಎಣ್ಣೆಯನ್ನು ಮಾತ್ರ ಪ್ಯಾಕ್ ಮಾಡುತ್ತೇವೆ.',
  storyLead2a: 'ಬಸವಣ್ಣನವರ ', storyLead2b: ' ತತ್ವ ಮತ್ತು ಡಾ. ಶಿವಕುಮಾರ ಸ್ವಾಮೀಜಿಯವರ ಸೇವೆಯಿಂದ ಪ್ರೇರಿತವಾದ ಈ ಗಾಣ, ಪ್ರಾಮಾಣಿಕ ದುಡಿಮೆ ಮತ್ತು ನ್ಯಾಯವಾದ ಬೆಲೆಯ ಮೇಲೆ ನಿಂತಿದೆ.',
  ticks: ['ರಾಸಾಯನಿಕ ರಿಫೈನಿಂಗ್ ಅಥವಾ ಬ್ಲೀಚಿಂಗ್ ಇಲ್ಲ', 'ಸಣ್ಣ ಬ್ಯಾಚ್, ಪ್ರತಿದಿನ ಹೊಸದಾಗಿ ಗಾಣ', 'ಸ್ಥಳೀಯ ರೈತರ ಬೀಜ, ಮೂಲ ಗೊತ್ತಿರುವಂಥದ್ದು', 'ಸಾಧ್ಯವಾದಷ್ಟು ಪ್ಲಾಸ್ಟಿಕ್ ಬಳಸುವುದಿಲ್ಲ'],
  compareEyebrow: 'ಮರದ ಗಾಣವೇ ಏಕೆ?', compareTitle: 'ಎಲ್ಲ ಎಣ್ಣೆಯೂ ಒಂದೇ ಅಲ್ಲ.',
  compareUs: 'ನಮ್ಮ ಮರದ ಗಾಣದ ಎಣ್ಣೆ', compareThem: 'ಸಾಮಾನ್ಯ ರಿಫೈನ್ಡ್ ಎಣ್ಣೆ',
  compare: [
    { k: 'ಹೇಗೆ ತೆಗೆಯಲಾಗುತ್ತದೆ', us: 'ಮರದ ಗಾಣದಲ್ಲಿ ನಿಧಾನವಾಗಿ', them: 'ವೇಗದ ಯಂತ್ರಗಳು ಮತ್ತು ರಾಸಾಯನಿಕ ದ್ರಾವಕಗಳು' },
    { k: 'ಉಷ್ಣತೆ', us: 'ಕಡಿಮೆ ಉಷ್ಣತೆ, ಹಾಗಾಗಿ ಸುವಾಸನೆ ಮತ್ತು ಪೋಷಕಾಂಶ ಉಳಿಯುತ್ತದೆ', them: 'ರಿಫೈನಿಂಗ್ ವೇಳೆ ಅತಿ ಹೆಚ್ಚು ಉಷ್ಣತೆ' },
    { k: 'ಶುದ್ಧೀಕರಣ', us: 'ಸಹಜವಾಗಿ ತಿಳಿಯಾಗಿಸಿ ಸೋಸಲಾಗುತ್ತದೆ', them: 'ಬ್ಲೀಚ್ ಮತ್ತು ಡಿಯೋಡರೈಸ್ ಮಾಡಲಾಗುತ್ತದೆ' },
    { k: 'ರುಚಿ ಮತ್ತು ವಾಸನೆ', us: 'ಸಹಜ ಬಣ್ಣ ಮತ್ತು ಬೀಜದ ಸುವಾಸನೆ', them: 'ರುಚಿ, ವಾಸನೆ ಎರಡೂ ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ' },
    { k: 'ಏನು ಸೇರಿಸಲಾಗುತ್ತದೆ', us: 'ಏನೂ ಇಲ್ಲ. ಕೇವಲ ಬೀಜ.', them: 'ಹಲವು ಬಾರಿ ಪ್ರಿಸರ್ವೇಟಿವ್ ಮತ್ತು ಇತರ ಸೇರ್ಪಡೆಗಳು' },
  ],
  processEyebrow: 'ನಾವು ಎಣ್ಣೆ ತೆಗೆಯುವ ರೀತಿ', processTitle: 'ನಿಧಾನವೇ ನಮ್ಮ ವಿಧಾನ, ಶುದ್ಧತೆಯೇ ಸ್ವಭಾವ.',
  steps: [
    { n: '01', t: 'ಬೀಜ ಆಯ್ಕೆ', img: '/img/01-seed-selection.webp', d: 'ಬೀಜಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ, ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಿ, ಕೈಯಿಂದ ಆರಿಸಲಾಗುತ್ತದೆ.' },
    { n: '02', t: 'ನಿಧಾನವಾಗಿ ಅರೆಯುವುದು', img: '/img/02-slow-grinding.webp', d: 'ಕಡಿಮೆ ಉಷ್ಣತೆಯಲ್ಲಿ ಮರದ ಗಾಣದಲ್ಲಿ ಅರೆಯುವುದರಿಂದ ಪೋಷಕಾಂಶ ಮತ್ತು ಸುವಾಸನೆ ಉಳಿಯುತ್ತದೆ.' },
    { n: '03', t: 'ಸಹಜವಾಗಿ ಸೋಸುವುದು', img: '/img/03-natural-filtering.webp', d: 'ಎಣ್ಣೆ ಸಹಜವಾಗಿ ತಿಳಿಯಾಗುತ್ತದೆ. ರಾಸಾಯನಿಕವಿಲ್ಲ, ಬ್ಲೀಚಿಂಗ್ ಇಲ್ಲ.' },
    { n: '04', t: 'ತಾಜಾ ಸಂಗ್ರಹ', img: '/img/04-oil-collection.webp', d: 'ಸಣ್ಣ ಬ್ಯಾಚ್‌ಗಳಲ್ಲಿ ತಾಜಾ ಪ್ಯಾಕ್ ಮಾಡಿ 24 ಗಂಟೆಯೊಳಗೆ ರವಾನಿಸಲಾಗುತ್ತದೆ.' },
  ],
  nRating: 'Google ರೇಟಿಂಗ್', nReviews: 'ಸಂತೃಪ್ತ ವಿಮರ್ಶೆಗಳು', nOils: 'ಶುದ್ಧ ಎಣ್ಣೆಗಳು', nPure: 'ಮರದ ಗಾಣ, ಏನನ್ನೂ ಸೇರಿಸಿಲ್ಲ',
  howEyebrow: 'ಆರ್ಡರ್ ಮಾಡುವುದು ಸುಲಭ', howTitle: 'ಮೂರು ಹಂತ, ತಾಜಾ ಎಣ್ಣೆ ಮನೆಗೆ.',
  how: [
    { n: '1', i: 'drop', t: 'ಎಣ್ಣೆ ಆರಿಸಿ', d: '5L ಅಥವಾ 15L ಕ್ಯಾನ್ ಆರಿಸಿ. ಬೇರೆ ಬೇರೆ ಎಣ್ಣೆಗಳನ್ನು ಒಟ್ಟಿಗೆ ಆರ್ಡರ್ ಮಾಡಬಹುದು.' },
    { n: '2', i: 'farm', t: 'ವಿಳಾಸ ನೀಡಿ', d: 'ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಳಾಸ ಸಾಕು. ಖಾತೆ ಬೇಕಿಲ್ಲ.' },
    { n: '3', i: 'shield', t: 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತ ಪಾವತಿ', d: 'PhonePe, Google Pay, UPI ಅಥವಾ ಕಾರ್ಡ್. ನಿಮ್ಮ ಮನೆ ಬಾಗಿಲಿಗೆ ಡೆಲಿವರಿ.' },
  ],
  galEyebrow: 'ಗಾಣದ ಒಳಗೆ', galTitle: 'ಬೀಜದಿಂದ ಬಾಟಲಿಯವರೆಗೆ, ಎಲ್ಲವೂ ಇಲ್ಲೇ.',
  revEyebrow: 'ಗ್ರಾಹಕರ ಮಾತು', revTitle: 'ತುಮಕೂರಿನ ಅಡುಗೆಮನೆಗಳ ಮೆಚ್ಚಿನ ಎಣ್ಣೆ.', revCount: '169+ Google ವಿಮರ್ಶೆಗಳು', revSource: 'Google ವಿಮರ್ಶೆ',
  faqEyebrow: 'ಪ್ರಶ್ನೋತ್ತರ', faqTitle: 'ಒಳ್ಳೆಯ ಎಣ್ಣೆಗೆ ಸ್ಪಷ್ಟ ಉತ್ತರಗಳು.', faqSubA: 'ಇನ್ನೂ ಸಂದೇಹವಿದೆಯೇ? ', faqSubB: ' ಗೆ ಕರೆ ಮಾಡಿ, ಸಂತೋಷದಿಂದ ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.',
  faqs: [
    { q: 'ಈ ಎಣ್ಣೆಗಳು ರಿಫೈನ್ ಮಾಡಿದವೇ?', a: 'ಇಲ್ಲ. ಪ್ರತಿಯೊಂದು ಎಣ್ಣೆಯನ್ನು ಕಡಿಮೆ ಉಷ್ಣತೆಯಲ್ಲಿ ಮರದ ಗಾಣದಲ್ಲಿ ತೆಗೆದು, ಸಹಜವಾಗಿ ತಿಳಿಯಾಗಲು ಬಿಡಲಾಗುತ್ತದೆ. ರಾಸಾಯನಿಕ ದ್ರಾವಕ, ಬ್ಲೀಚಿಂಗ್ ಅಥವಾ ಡಿಯೋಡರೈಸಿಂಗ್ ಎಂದಿಗೂ ಬಳಸುವುದಿಲ್ಲ.' },
    { q: 'ಆರ್ಡರ್ ಮಾಡುವುದು ಹೇಗೆ?', a: 'ಎಣ್ಣೆ ಮತ್ತು ಅಳತೆ ಆರಿಸಿ, "ಈಗಲೇ ಖರೀದಿಸಿ" ಒತ್ತಿ, ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಳಾಸ ನಮೂದಿಸಿ, ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ. ಲಾಗಿನ್ ಅಥವಾ OTP ಬೇಕಿಲ್ಲ. ಪಾವತಿ ಯಶಸ್ವಿಯಾದ ತಕ್ಷಣ ನಿಮ್ಮ ಆರ್ಡರ್ ದೃಢಪಡುತ್ತದೆ.' },
    { q: 'ಪಾವತಿ ಹೇಗೆ ಮಾಡುವುದು?', a: 'ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ PhonePe, Google Pay ಅಥವಾ ಯಾವುದೇ UPI ಆ್ಯಪ್, ಡೆಬಿಟ್/ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್ ಅಥವಾ ವಾಲೆಟ್ ಮೂಲಕ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ. ಫೋನ್‌ನಲ್ಲಿ PhonePe ಅಥವಾ Google Pay ನೇರವಾಗಿ ತೆರೆಯುತ್ತದೆ, ನೀವು UPI PIN ಹಾಕಿದರೆ ಸಾಕು. ಪಾವತಿಗಳನ್ನು PhonePe ಅಥವಾ Razorpay ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ವಹಿಸುತ್ತವೆ. ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ ಇಲ್ಲ.' },
    { q: 'ಪಾವತಿ ವಿಫಲವಾದರೆ ಅಥವಾ ಹಣ ಎರಡು ಬಾರಿ ಕಡಿತವಾದರೆ?', a: 'ಪಾವತಿ ವಿಫಲವಾದರೆ ನಿಮ್ಮ ಆರ್ಡರ್ ಉಳಿದಿರುತ್ತದೆ, "ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್" ಪುಟದಿಂದ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಬಹುದು. ಹಣ ಕಡಿತವಾಗಿ ಆರ್ಡರ್ ದೃಢಪಡದಿದ್ದರೆ, ಅದು ತಾನಾಗಿಯೇ ದೃಢಪಡುತ್ತದೆ ಅಥವಾ ಪೇಮೆಂಟ್ ಗೇಟ್‌ವೇ (PhonePe ಅಥವಾ Razorpay) ಹಣವನ್ನು ನಿಮ್ಮ ಖಾತೆಗೆ ಹಿಂದಿರುಗಿಸುತ್ತದೆ.' },
    { q: 'ಡೆಲಿವರಿ ಶುಲ್ಕ ಎಷ್ಟು?', a: '₹2,500 ಮೇಲ್ಪಟ್ಟ ಆರ್ಡರ್‌ಗಳಿಗೆ ಡೆಲಿವರಿ ಉಚಿತ. ಅದಕ್ಕಿಂತ ಕಡಿಮೆಯಾದರೆ ₹99 ಡೆಲಿವರಿ ಶುಲ್ಕ.' },
    { q: 'ಗಾಣದ ಎಣ್ಣೆಯನ್ನು ಹೇಗೆ ಇಡಬೇಕು?', a: 'ಕ್ಯಾನ್ ಮುಚ್ಚಿಡಿ, ನೇರ ಬಿಸಿಲು ಮತ್ತು ಒಲೆಯಿಂದ ದೂರ ಇಡಿ. ತಳದಲ್ಲಿ ಸ್ವಲ್ಪ ಮಡ್ಡಿ ಕಂಡರೆ ಅದು ಸಹಜ, ಎಣ್ಣೆ ರಿಫೈನ್ ಆಗಿಲ್ಲ ಎಂಬುದರ ಗುರುತು.' },
    { q: 'ನಮ್ಮ ಅಡುಗೆಗೆ ಮತ್ತು ಕರಿಯಲು ಬಳಸಬಹುದೇ?', a: 'ಹೌದು. ವಿಶೇಷವಾಗಿ ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಹೆಚ್ಚಿನ ಉರಿ ತಾಳುತ್ತದೆ, ಕರಿಯಲು, ಒಗ್ಗರಣೆಗೆ ಮತ್ತು ದಿನನಿತ್ಯದ ಪಲ್ಯಕ್ಕೆ ಸೂಕ್ತ.' },
    { q: 'ಬಲ್ಕ್ ಆಗಿ ಪೂರೈಸುತ್ತೀರಾ?', a: 'ಹೌದು, ಹೋಟೆಲ್, ಮೆಸ್, ಕ್ಯಾಟರರ್ ಮತ್ತು ಅಂಗಡಿಗಳಿಗೆ ಸಗಟು ಬೆಲೆಯಲ್ಲಿ. ಬಲ್ಕ್ ಆರ್ಡರ್ ಫಾರ್ಮ್ ಬಳಸಿ ಅಥವಾ ನಮಗೆ ಕರೆ ಮಾಡಿ.' },
  ],
  bulkEyebrow: 'ಸಗಟು', bulkTitle: 'ಹೋಟೆಲ್, ಮೆಸ್ ಅಥವಾ ಅಂಗಡಿ ನಡೆಸುತ್ತಿದ್ದೀರಾ?',
  bulkText: 'ಬಲ್ಕ್ ಮತ್ತು ನಿಯಮಿತ ಆರ್ಡರ್‌ಗಳಿಗೆ ವಿಶೇಷ ಸಗಟು ಬೆಲೆ. ಪ್ರತಿ ವಾರ ತಾಜಾ, ನಿಯಮಿತ ಪೂರೈಕೆ.',
  bulkPrice: 'ಬಲ್ಕ್ ಬೆಲೆ ಪಡೆಯಿರಿ', bulkCall: '📞 ಗಾಣಕ್ಕೆ ಕರೆ ಮಾಡಿ',
};

/** Has a real photo (not just the illustrated stand-in). */
const hasPhoto = (p: Product) => !!(p.variants[0]?.imageUrl || p.imageUrl)?.trim();

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CdnPipe, OilArtPipe, RouterLink, InrPipe, ProductCardComponent, IconComponent, RevealDirective, CountUpDirective],
  template: `
    @let t = tx();
    <!-- HERO: deliberately short so the oils are on screen the moment the page opens -->
    <section class="hero">
      <div class="glow"></div>
      <div class="glow g2"></div>
      <div class="sparks" aria-hidden="true">@for (s of sparks; track $index) { <i [style.left.%]="s.x" [style.animation-delay.s]="s.d" [style.animation-duration.s]="s.t" [style.--sz.px]="s.z"></i> }</div>
      <div class="wrap hero-in">
        <div class="hero-copy reveal">
          <div class="saints">
            <img src="/img/basavanna.webp" [alt]="t.altBasavanna">
            <img src="/img/swamiji.webp" [alt]="t.altSwamiji">
            <span class="kn">ಕಾಯಕವೇ ಕೈಲಾಸ</span>
          </div>
          <h1><span>{{ t.h1a }}</span><em class="gold-text">{{ t.h1b }}</em></h1>
          <p>{{ t.heroP }}</p>
          <div class="hero-cta">
            <a routerLink="/" fragment="oils" class="btn btn-gold btn-lg">{{ t.shopNow }} <app-icon name="arrow" [size]="18" /></a>
            <a class="btn btn-glass btn-lg" [href]="wa(t.waMsg)" target="_blank" rel="noopener">
              <svg viewBox="0 0 32 32" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.2-.5-.2-.7.1l-1 1.3c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6 0-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.3 3.6 5.7 5 2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5 0-.2-.3-.3-.6-.4Z"/></svg>
              {{ t.waShort }}
            </a>
          </div>
          <div class="trust">
            <span><app-icon name="star" [size]="15" /> {{ t.chipReviews }}</span>
            <span><app-icon name="truck" [size]="16" /> {{ t.chipDelivery }}</span>
            <span><app-icon name="shield" [size]="16" /> {{ t.chipPay }}</span>
          </div>
        </div>

        <!-- Stage: the real cans in temple-arch frames, with a turning seal -->
        <div class="stage reveal" aria-hidden="true">
          <div class="halo"></div>
          <div class="rays"></div>
          @for (p of heroCans(); track p.id; let i = $index) {
            <div class="arch" [class]="'arch a' + i"><img [src]="(p.variants[0].imageUrl || p.imageUrl) | cdn: (i === 1 ? 260 : 190) : (p | oilArt: p.variants[0].size)" alt=""></div>
          }
          <span class="pill p0"><app-icon name="farm" [size]="15" /> {{ t.pills[0] }}</span>
          <span class="pill p1"><app-icon name="flame" [size]="15" /> {{ t.pills[1] }}</span>
          <span class="pill p2"><app-icon name="leaf" [size]="15" /> {{ t.pills[2] }}</span>
          <svg class="seal" viewBox="0 0 120 120">
            <defs><path id="sealPath" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
            <circle cx="60" cy="60" r="58" />
            <text><textPath href="#sealPath" textLength="286" lengthAdjust="spacing">{{ t.seal }}</textPath></text>
          </svg>
          <span class="seal-core"><app-icon name="drop" [size]="26" [stroke]="1.8" /></span>
        </div>
      </div>
    </section>

    <!-- SHOP -->
    <section id="oils" class="shop">
      <div class="wrap">
        <div class="shop-head">
          <div>
            <h2>{{ t.chooseOil }}</h2>
            <p>{{ t.chooseOilSub }}</p>
          </div>
          <div class="view-toggle" role="tablist">
            <button role="tab" [class.on]="view() === 'cards'" (click)="view.set('cards')">{{ t.viewCards }}</button>
            <button role="tab" [class.on]="view() === 'list'" (click)="view.set('list')">{{ t.viewQuick }}</button>
          </div>
        </div>

        @if (error()) {
          <div class="alert alert-err">{{ error() }} <button class="btn btn-ghost" (click)="load()">{{ t.retry }}</button></div>
        }

        @if (loading()) {
          <div class="grid">
            @for (i of [1,2,3,4,5,6]; track i) { <div class="skeleton" style="height: 470px"></div> }
          </div>
        } @else if (view() === 'cards') {
          <div class="grid">
            @for (p of products(); track p.id; let i = $index) {
              <app-product-card [product]="p" class="reveal" [style.animation-delay.ms]="i * 70" />
            }
          </div>
        } @else {
          <!-- Quick order: every oil and size on one screen, for regular customers -->
          <div class="quick card">
            <div class="qhead"><span>{{ t.qOil }}</span><span>{{ t.qSize }}</span><span>{{ t.qPrice }}</span><span>{{ t.qQty }}</span></div>
            @for (p of products(); track p.id) {
              @let pt = i18n.product(p);
              @for (v of p.variants; track v.id) {
                <div class="qrow">
                  <a [routerLink]="['/oil', p.slug]" class="qname">
                    <img [src]="(v.imageUrl || p.imageUrl) | cdn: 60 : (p | oilArt: v.size)" alt="" loading="lazy">
                    <span><b>{{ pt.name }}</b><small [class.kn]="!i18n.isKn()">{{ pt.altName }}</small></span>
                  </a>
                  <span class="qsize">{{ v.size }}</span>
                  <span>
                    <span class="price">{{ v.price | inr }}</span>
                    @if (v.mrp > v.price) { <span class="mrp">{{ v.mrp | inr }}</span> }
                  </span>
                  @if (!v.inStock) {
                    <span class="sold">{{ t.soldOut }}</span>
                  } @else if (cart.qtyOf(v.id) === 0) {
                    <button class="btn btn-ghost add" (click)="cart.add(p, v)">{{ t.add }}</button>
                  } @else {
                    <div class="stepper">
                      <button (click)="cart.setQty(v.id, cart.qtyOf(v.id) - 1)">−</button>
                      <span>{{ cart.qtyOf(v.id) }}</span>
                      <button (click)="cart.setQty(v.id, cart.qtyOf(v.id) + 1)">+</button>
                    </div>
                  }
                </div>
              }
            }
            @if (cart.count() > 0) {
              <div class="qfoot">
                <span>{{ cart.count() }} {{ t.cans }} · <b>{{ cart.subtotal() | inr }}</b></span>
                <a routerLink="/checkout" class="btn btn-gold">{{ t.checkout }}</a>
              </div>
            }
          </div>
        }

        <div class="wa-strip" reveal>
          <span class="wa-ic"><svg viewBox="0 0 32 32" width="22" height="22"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.2-.5-.2-.7.1l-1 1.3c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6 0-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.3 3.6 5.7 5 2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5 0-.2-.3-.3-.6-.4Z"/></svg></span>
          <span class="wa-txt"><b>{{ t.waTitle }}</b> {{ t.waText }}</span>
          <a class="btn btn-wa" [href]="wa(t.waMsg)" target="_blank" rel="noopener">{{ t.waBtn }}</a>
        </div>
      </div>
    </section>

    <!-- PROMISE -->
    <section class="promise">
      <div class="wrap promise-grid">
        @for (x of t.promises; track x.i; let i = $index) {
          <div [reveal]="i * 90"><span class="ic"><app-icon [name]="x.i" [size]="24" /></span><b>{{ x.t }}</b><small>{{ x.d }}</small></div>
        }
      </div>
    </section>

    <!-- OIL FINDER -->
    <section class="section finder-sec">
      <div class="wrap">
        <div class="center" reveal>
          <span class="eyebrow">{{ t.finderEyebrow }}</span>
          <h2 class="section-title">{{ t.finderTitle }}</h2>
          <div class="ornament"><i></i></div>
          <p class="section-sub mx">{{ t.finderSub }}</p>
        </div>
        <div class="finder" reveal="100">
          <div class="uses" role="tablist">
            @for (u of uses; track u.k) {
              <button role="tab" [class.on]="useKey() === u.k" [attr.aria-selected]="useKey() === u.k" (click)="pickUse(u)">
                <span class="ui"><app-icon [name]="u.i" [size]="22" /></span>{{ t.uses[u.k].t }}
              </button>
            }
          </div>
          <div class="matches">
            <p class="note"><app-icon name="leaf" [size]="18" /> {{ t.uses[useKey()].note }}</p>
            <div class="mgrid">
              @for (p of matches(); track p.id) {
                @let pt = i18n.product(p);
                <article class="mcard" [style.--accent]="p.accent || '#d9a441'">
                  <a [routerLink]="['/oil', p.slug]" class="mimg"><img [src]="(p.variants[0].imageUrl || p.imageUrl) | cdn: 300 : (p | oilArt: p.variants[0].size)" [alt]="pt.name" loading="lazy"></a>
                  <div class="mbody">
                    <a [routerLink]="['/oil', p.slug]"><h3>{{ pt.name }}</h3></a>
                    @if (pt.altName) { <span class="alt" [class.kn]="!i18n.isKn()">{{ pt.altName }}</span> }
                    <small>{{ pt.bestFor }}</small>
                    <div class="mfoot">
                      <span>{{ t.fromPre }}<b>{{ fromPrice(p) | inr }}</b>{{ t.fromPost }}</span>
                      @if (firstInStock(p); as v) {
                        <button class="btn btn-primary" (click)="cart.add(p, v)">
                          @if (cart.qtyOf(v.id) > 0) { ✓ {{ t.inCartPre }}{{ cart.qtyOf(v.id) }}{{ t.inCartPost }} } @else { {{ t.addPre }}{{ v.size }}{{ t.addPost }} }
                        </button>
                      } @else { <span class="sold">{{ t.soldOut }}</span> }
                    </div>
                  </div>
                </article>
              }
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- STORY -->
    <section id="story" class="section story-sec">
      <div class="wrap story">
        <div class="story-img" reveal>
          <img src="/img/story.webp" width="1400" height="933" [alt]="t.storyAlt" loading="lazy">
          <div class="since"><b>2024</b><span>{{ t.founded }}</span></div>
        </div>
        <div reveal="120">
          <span class="eyebrow">{{ t.storyEyebrow }}</span>
          <h2 class="section-title">{{ t.storyTitle }}</h2>
          <p class="lead">{{ t.storyLead }}</p>
          <p class="lead">{{ t.storyLead2a }}<span class="kn">ಕಾಯಕವೇ ಕೈಲಾಸ</span>{{ t.storyLead2b }}</p>
          <ul class="ticks">
            @for (x of t.ticks; track $index) { <li>{{ x }}</li> }
          </ul>
        </div>
      </div>
    </section>

    <!-- COMPARE -->
    <section class="section compare-sec">
      <div class="wrap">
        <div class="center" reveal>
          <span class="eyebrow">{{ t.compareEyebrow }}</span>
          <h2 class="section-title">{{ t.compareTitle }}</h2>
          <div class="ornament"><i></i></div>
        </div>
        <div class="compare" reveal="100">
          <div class="ch">
            <span></span>
            <span class="us"><img [src]="shop.logo" alt="" width="34" height="34"> {{ t.compareUs }}</span>
            <span class="them">{{ t.compareThem }}</span>
          </div>
          @for (r of t.compare; track $index) {
            <div class="cr">
              <span class="ck">{{ r.k }}</span>
              <span class="us"><i class="yes"><app-icon name="check" [size]="14" [stroke]="2.6" /></i>{{ r.us }}</span>
              <span class="them"><i class="no"><app-icon name="x" [size]="12" [stroke]="2.6" /></i>{{ r.them }}</span>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- PROCESS -->
    <section class="section process-sec">
      <div class="wrap">
        <div reveal>
          <span class="eyebrow">{{ t.processEyebrow }}</span>
          <h2 class="section-title">{{ t.processTitle }}</h2>
        </div>
        <div class="process">
          @for (s of t.steps; track s.n; let i = $index) {
            <div class="step" [reveal]="i * 110">
              <div class="step-img"><img [src]="s.img" [alt]="s.t" loading="lazy"><span>{{ s.n }}</span></div>
              <h3>{{ s.t }}</h3>
              <p>{{ s.d }}</p>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- NUMBERS -->
    <section class="numbers">
      <div class="wrap ngrid">
        <div reveal><b><span [countUp]="4.9" [decimals]="1"></span><small>★</small></b><span>{{ t.nRating }}</span></div>
        <div reveal="90"><b><span [countUp]="169" suffix="+"></span></b><span>{{ t.nReviews }}</span></div>
        <div reveal="180"><b><span [countUp]="products().length || 6"></span></b><span>{{ t.nOils }}</span></div>
        <div reveal="270"><b><span [countUp]="100" suffix="%"></span></b><span>{{ t.nPure }}</span></div>
      </div>
    </section>

    <!-- HOW TO ORDER -->
    <section class="section">
      <div class="wrap">
        <div class="center" reveal>
          <span class="eyebrow">{{ t.howEyebrow }}</span>
          <h2 class="section-title">{{ t.howTitle }}</h2>
          <div class="ornament"><i></i></div>
        </div>
        <div class="how">
          @for (h of t.how; track h.n; let i = $index) {
            <div [reveal]="i * 120">
              <span class="hn">{{ h.n }}</span>
              <span class="hi"><app-icon [name]="h.i" [size]="26" /></span>
              <h3>{{ h.t }}</h3><p>{{ h.d }}</p>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- GALLERY: a slow, endless strip of real photos from the mill -->
    <section class="gallery-sec" aria-labelledby="gal-title">
      <div class="wrap center" reveal>
        <span class="eyebrow">{{ t.galEyebrow }}</span>
        <h2 class="section-title" id="gal-title">{{ t.galTitle }}</h2>
        <div class="ornament"><i></i></div>
      </div>
      <div class="marquee">
        <div class="track">
          @for (n of [0, 1]; track n) {
            @for (g of gallery(); track $index) {
              <figure [class.tall]="g.tall" [attr.aria-hidden]="n === 1 ? 'true' : null">
                <img [src]="g.src" [alt]="n === 0 ? g.alt : ''" loading="lazy">
              </figure>
            }
          }
        </div>
      </div>
    </section>

    <!-- REVIEWS -->
    <section class="section reviews-sec">
      <div class="wrap">
        <div class="rev-head" reveal>
          <div>
            <span class="eyebrow">{{ t.revEyebrow }}</span>
            <h2 class="section-title">{{ t.revTitle }}</h2>
          </div>
          <div class="score">
            <svg viewBox="0 0 48 48" width="34" height="34" aria-label="Google"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.5Z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7Z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A12 12 0 0 1 12.7 28l-6.5 5C9.5 39.6 16.2 44 24 44Z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5Z"/></svg>
            <b>4.9</b><span>★★★★★<small>{{ t.revCount }}</small></span>
          </div>
        </div>
        <div class="reviews">
          @for (r of reviews; track r.n; let i = $index) {
            <figure class="card" [reveal]="i * 110">
              <span class="qmark"><app-icon name="quote" [size]="34" [stroke]="0" /></span>
              <div class="stars">★★★★★</div>
              <blockquote>{{ r.q }}</blockquote>
              <figcaption><span class="av">{{ r.n[0] }}</span>{{ r.n }}<small>{{ t.revSource }}</small></figcaption>
            </figure>
          }
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="section">
      <div class="wrap faq-wrap">
        <div reveal>
          <span class="eyebrow">{{ t.faqEyebrow }}</span>
          <h2 class="section-title">{{ t.faqTitle }}</h2>
          <p class="section-sub">{{ t.faqSubA }}<a [href]="'tel:' + shop.phone"><b>{{ shop.phone }}</b></a>{{ t.faqSubB }}</p>
        </div>
        <div class="faq" reveal="100">
          @for (f of t.faqs; track $index; let i = $index) {
            <details [open]="i === 0">
              <summary>{{ f.q }}</summary>
              <p>{{ f.a }}</p>
            </details>
          }
        </div>
      </div>
    </section>

    <!-- BULK CTA -->
    <section class="wrap bulk" reveal>
      <div>
        <span class="eyebrow light">{{ t.bulkEyebrow }}</span>
        <h2>{{ t.bulkTitle }}</h2>
        <p>{{ t.bulkText }}</p>
      </div>
      <div class="bulk-cta">
        <a routerLink="/contact" class="btn btn-gold btn-lg">{{ t.bulkPrice }}</a>
        <a [href]="'tel:' + shop.phone" class="btn btn-lg call-btn">{{ t.bulkCall }}</a>
      </div>
    </section>
  `,
  styles: [`
    /* ---------- gallery strip ---------- */
    .gallery-sec { padding: 80px 0 30px; overflow: hidden; }
    .marquee { margin-top: 34px; mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
    .track { display: flex; align-items: center; gap: 18px; width: max-content; animation: slide 60s linear infinite; padding: 14px 0 24px; }
    .marquee:hover .track { animation-play-state: paused; }
    @keyframes slide { to { transform: translateX(calc(-50% - 9px)); } }
    .track figure { margin: 0; width: 300px; height: 220px; border-radius: 22px; overflow: hidden; flex: none; box-shadow: 0 22px 40px -28px rgba(31,61,43,.6); border: 4px solid #fff; transform: rotate(-1.2deg); }
    .track figure:nth-child(even) { transform: rotate(1.4deg) translateY(8px); }
    .track figure.tall { width: 190px; height: 250px; border-radius: 999px 999px 22px 22px; }
    .track img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 40%; transition: transform .6s; }
    .track figure:hover img { transform: scale(1.06); }

    /* ---------- hero ---------- */
    .hero { position: relative; background:
        radial-gradient(60% 90% at 88% 10%, rgba(217,164,65,.22) 0%, transparent 60%),
        radial-gradient(120% 140% at 85% 0%, #2d5a3e 0%, var(--green-800) 45%, var(--green-900) 100%);
      color: #fff; padding: 34px 0 110px; overflow: hidden; }
    .hero::after { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .5;
      background-image: radial-gradient(rgba(240,205,127,.18) 1px, transparent 1px); background-size: 22px 22px;
      mask-image: linear-gradient(100deg, transparent 35%, #000 75%); -webkit-mask-image: linear-gradient(100deg, transparent 35%, #000 75%); }
    .glow { position: absolute; width: 520px; height: 520px; right: -120px; top: -200px; background: radial-gradient(circle, rgba(240,205,127,.35), transparent 60%); filter: blur(10px); animation: breathe 7s ease-in-out infinite; }
    .glow.g2 { width: 380px; height: 380px; left: -160px; right: auto; top: auto; bottom: -220px; background: radial-gradient(circle, rgba(76,140,98,.45), transparent 65%); animation-delay: -3s; }
    @keyframes breathe { 50% { transform: scale(1.12); opacity: .75; } }
    .sparks { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
    .sparks i { position: absolute; bottom: -10px; width: var(--sz); height: var(--sz); border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
      background: radial-gradient(circle at 35% 35%, #fff6d8, #e7b54e 60%, #b8842a); opacity: 0; animation: floatUp linear infinite; filter: drop-shadow(0 0 6px rgba(240,205,127,.7)); }
    @keyframes floatUp { 0% { transform: translateY(0) rotate(-45deg); opacity: 0; } 12% { opacity: .9; } 85% { opacity: .5; } 100% { transform: translateY(-340px) rotate(-45deg); opacity: 0; } }

    .hero-in { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 40px; }
    .hero-copy { max-width: 640px; }
    .saints { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
    .saints img { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 2px solid var(--gold-300); background: #fff; box-shadow: 0 0 0 4px rgba(240,205,127,.12); }
    .saints img + img { margin-left: -14px; }
    .saints span { color: var(--gold-300); font-size: 15px; margin-left: 6px; }
    h1 { font-size: clamp(34px, 5.2vw, 64px); letter-spacing: -.025em; line-height: 1.02; }
    h1 span, h1 em { display: block; }
    h1 em { font-style: italic; font-weight: 500; padding: 0 6px .08em 0; }
    .hero-copy p { margin: 16px 0 22px; opacity: .86; font-size: 17.5px; max-width: 520px; }
    .hero-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 22px; }
    .hero-cta .btn { gap: 10px; }
    .hero-cta .btn-gold { box-shadow: 0 14px 30px -12px rgba(231,181,78,.7); }
    .btn-glass { background: rgba(255,255,255,.08); color: #fff; border: 1px solid rgba(255,255,255,.28); backdrop-filter: blur(8px); }
    .btn-glass:hover { background: rgba(255,255,255,.16); border-color: rgba(240,205,127,.6); }
    .btn-glass svg { color: #5fd37f; }
    .trust { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 18px; font-size: 13.5px; color: rgba(255,255,255,.82); }
    .trust span { display: inline-flex; align-items: center; gap: 7px; }
    .trust span + span::before { content: ''; width: 4px; height: 4px; border-radius: 50%; background: var(--gold-500); margin-right: 11px; opacity: .8; }
    .trust app-icon { color: var(--gold-300); }

    .stage { position: relative; width: 470px; height: 400px; flex: none; margin: -10px 0 -20px; }
    .halo { position: absolute; left: 50%; top: 48%; width: 400px; height: 400px; transform: translate(-50%, -50%); border-radius: 50%;
      background: radial-gradient(circle, rgba(247,220,150,.5) 0%, rgba(231,181,78,.18) 38%, transparent 68%); animation: breathe 6s ease-in-out infinite; }
    .rays { position: absolute; left: 50%; top: 48%; width: 520px; height: 520px; transform: translate(-50%, -50%); border-radius: 50%; opacity: .35;
      background: repeating-conic-gradient(from 0deg, rgba(240,205,127,.35) 0deg 2deg, transparent 2deg 15deg);
      mask-image: radial-gradient(circle, #000 20%, transparent 62%); -webkit-mask-image: radial-gradient(circle, #000 20%, transparent 62%); animation: spin 90s linear infinite; }
    .arch { position: absolute; bottom: 30px; overflow: hidden; border-radius: 999px 999px 26px 26px; background: #fbf7ef;
      border: 4px solid #fff8e8; box-shadow: 0 0 0 1px rgba(240,205,127,.6), 0 40px 60px -28px rgba(0,0,0,.75), 0 0 60px -10px rgba(240,205,127,.35);
      transition: transform .6s cubic-bezier(.2,.7,.2,1); }
    .arch img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 42%; }
    .arch::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 2px rgba(231,181,78,.45); pointer-events: none; }
    .a1 { left: 50%; width: 210px; height: 320px; margin-left: -105px; z-index: 3; animation: bob 6s ease-in-out infinite; }
    .a0, .a2 { width: 150px; height: 228px; z-index: 2; filter: saturate(.92); }
    .a0 { left: 22px; transform: rotate(-9deg); }
    .a2 { right: 22px; transform: rotate(9deg); }
    .stage:hover .a0 { transform: rotate(-13deg) translateX(-10px); }
    .stage:hover .a2 { transform: rotate(13deg) translateX(10px); }
    @keyframes bob { 50% { transform: translateY(-10px); } }
    .pill { position: absolute; z-index: 4; display: inline-flex; align-items: center; gap: 7px; padding: 8px 13px; border-radius: 999px; white-space: nowrap;
      background: rgba(255,250,238,.94); color: var(--green-900); font-size: 12.5px; font-weight: 700; box-shadow: 0 14px 28px -12px rgba(0,0,0,.55);
      animation: bob 5s ease-in-out infinite; }
    .pill app-icon { color: var(--gold-600); }
    .p0 { left: -18px; top: 120px; animation-delay: -1s; }
    .p1 { right: -26px; top: 200px; animation-delay: -2.5s; }
    .p2 { left: 36px; bottom: 0; animation-delay: -4s; }
    .seal { position: absolute; right: 28px; top: 6px; width: 104px; height: 104px; z-index: 5; animation: spin 18s linear infinite; }
    .seal circle { fill: var(--gold-500); stroke: #f7dc96; stroke-width: 1.5; }
    .seal text { font: 800 8.4px var(--sans); fill: var(--green-900); }
    .seal-core { position: absolute; right: 28px; top: 6px; width: 104px; height: 104px; z-index: 6; display: grid; place-items: center; color: var(--green-900); pointer-events: none; }
    .seal-core::before { content: ''; position: absolute; width: 52px; height: 52px; border-radius: 50%; background: #f7dc96; box-shadow: inset 0 0 0 2px var(--gold-600); }
    .seal-core app-icon { position: relative; }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* ---------- shop ---------- */
    .shop { margin-top: -78px; position: relative; z-index: 3; padding-bottom: 30px; }
    .shop-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 18px; color: #fff; }
    .shop-head h2 { font-size: 28px; }
    .shop-head p { opacity: .8; font-size: 14.5px; }
    .view-toggle { display: flex; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2); border-radius: 999px; padding: 4px; backdrop-filter: blur(6px); }
    .view-toggle button { border: 0; background: transparent; color: #fff; padding: 8px 14px; border-radius: 999px; cursor: pointer; font-weight: 600; font-size: 13.5px; transition: background .2s, color .2s; }
    .view-toggle button.on { background: #fff; color: var(--green-800); }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }

    .quick { padding: 6px 0; overflow: hidden; }
    .qhead, .qrow { display: grid; grid-template-columns: 2fr .6fr 1fr 1fr; align-items: center; gap: 12px; padding: 10px 18px; }
    .qhead { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 700; border-bottom: 1px solid var(--line); }
    .qrow { border-bottom: 1px dashed var(--line); transition: background .15s; }
    .qrow:hover { background: #fffaf0; }
    .qname { display: flex; align-items: center; gap: 12px; }
    .qname img { width: 48px; height: 48px; border-radius: 12px; object-fit: cover; }
    .qname small { display: block; color: var(--gold-600); font-size: 12.5px; }
    .qsize { font-weight: 700; background: var(--sand); padding: 4px 10px; border-radius: 8px; justify-self: start; }
    .qrow .price { margin-right: 6px; }
    .add { height: 38px; justify-self: start; }
    .sold { color: var(--muted); font-size: 14px; }
    .qfoot { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; background: var(--gold-100); }

    .wa-strip { margin-top: 26px; display: flex; align-items: center; gap: 16px; padding: 16px 18px 16px 16px; border-radius: 20px; background: linear-gradient(90deg, #e3f7ea, #f1fbf4); border: 1px solid #c8ecd5; }
    .wa-ic { width: 44px; height: 44px; border-radius: 14px; background: #25d366; color: #fff; display: grid; place-items: center; flex: none; box-shadow: 0 8px 18px -8px rgba(37,211,102,.8); }
    .wa-txt { flex: 1; color: #24463a; }

    /* ---------- promise ---------- */
    .promise { background: linear-gradient(180deg, var(--sand), #f7f0e1); padding: 34px 0; margin-top: 44px; border-block: 1px solid var(--line); }
    .promise-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
    .promise-grid div { display: grid; grid-template-columns: auto 1fr; column-gap: 14px; align-items: center; }
    .promise-grid .ic { grid-row: span 2; width: 52px; height: 52px; border-radius: 16px; background: #fff; color: var(--green-700); display: grid; place-items: center; box-shadow: var(--shadow-sm), inset 0 0 0 1px rgba(217,164,65,.35); transition: transform .3s, background .3s, color .3s; }
    .promise-grid div:hover .ic { transform: translateY(-3px) rotate(-6deg); background: var(--green-700); color: var(--gold-300); }
    .promise-grid b { font-family: var(--serif); font-size: 18px; color: var(--green-800); }
    .promise-grid small { color: var(--muted); }

    /* ---------- finder ---------- */
    .center { text-align: center; }
    .center .eyebrow::before { display: none; }
    .mx { margin-inline: auto; }
    .finder { margin-top: 34px; display: grid; grid-template-columns: 290px 1fr; gap: 22px; background: #fff; border: 1px solid var(--line); border-radius: 28px; padding: 14px; box-shadow: var(--shadow-md); }
    .uses { display: grid; gap: 6px; align-content: start; background: var(--cream); border-radius: 20px; padding: 8px; }
    .uses button { display: flex; align-items: center; gap: 12px; text-align: left; border: 0; background: transparent; padding: 10px 12px; border-radius: 14px; cursor: pointer; font-weight: 600; font-size: 15px; color: var(--ink); transition: background .2s, color .2s, transform .2s; }
    .uses button:hover { background: #fff; transform: translateX(2px); }
    .uses button.on { background: var(--green-700); color: #fff; box-shadow: 0 10px 22px -12px rgba(31,61,43,.9); }
    .ui { width: 38px; height: 38px; border-radius: 12px; background: #fff; color: var(--gold-600); display: grid; place-items: center; flex: none; box-shadow: inset 0 0 0 1px var(--line); }
    .uses button.on .ui { background: rgba(255,255,255,.12); color: var(--gold-300); box-shadow: none; }
    .matches { padding: 10px 8px 8px; display: grid; gap: 14px; align-content: start; }
    .note { display: flex; gap: 8px; align-items: center; color: var(--green-700); font-weight: 500; background: var(--green-100); padding: 10px 14px; border-radius: 14px; animation: rise .4s ease both; }
    .mgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .mcard { border: 1px solid var(--line); border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; animation: rise .45s cubic-bezier(.2,.7,.2,1) both; transition: transform .25s, box-shadow .25s; background: #fff; }
    .mcard:nth-child(2) { animation-delay: .07s; } .mcard:nth-child(3) { animation-delay: .14s; }
    .mcard:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .mimg { display: block; aspect-ratio: 16/10; overflow: hidden; background: radial-gradient(120% 90% at 50% 100%, color-mix(in srgb, var(--accent) 40%, #fff), #fbf7ef 70%); }
    .mimg img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
    .mcard:hover .mimg img { transform: scale(1.06); }
    .mbody { padding: 12px 14px 14px; display: grid; gap: 2px; flex: 1; min-width: 0; }
    .mbody h3 { font-size: 18px; color: var(--green-800); }
    .mbody .alt { color: var(--gold-600); font-size: 13px; }
    .mbody small { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .mfoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; font-size: 14px; }
    .mfoot .btn { height: 38px; padding: 0 14px; font-size: 13.5px; }

    /* ---------- story ---------- */
    .story { display: grid; grid-template-columns: 1fr 1.05fr; gap: 56px; align-items: center; }
    .story-img { position: relative; padding-bottom: 62px; }
    .story-img::before { content: ''; position: absolute; inset: -14px 14px 48px -14px; border: 2px solid var(--gold-300); border-radius: 30px; }
    /* Whole photo, never cropped: the frame takes the picture's own shape (3:2) on every screen. */
    .story-img img { position: relative; display: block; border-radius: 26px; width: 100%; height: auto; aspect-ratio: 1400 / 933; object-fit: contain; background: var(--sand); box-shadow: var(--shadow-lg); }
    /* Sits below the photo's corner, so it never covers anyone in the picture. */
    .since { position: absolute; right: 18px; bottom: 0; display: flex; align-items: baseline; gap: 10px; background: linear-gradient(160deg, #f3d58a, var(--gold-500)); color: var(--green-900); border-radius: 18px; padding: 12px 18px; box-shadow: var(--shadow-md); }
    .since b { display: block; font-family: var(--serif); font-size: 26px; line-height: 1; }
    .since span { font-size: 12.5px; font-weight: 600; }
    .lead { color: #4a463d; margin-top: 16px; font-size: 16.5px; }
    .ticks { list-style: none; padding: 0; margin: 22px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .ticks li { padding-left: 28px; position: relative; font-weight: 500; }
    .ticks li::before { content: '✓'; position: absolute; left: 0; top: 0; width: 20px; height: 20px; border-radius: 50%; background: var(--green-100); color: var(--ok); font-size: 12px; display: grid; place-items: center; font-weight: 800; }

    /* ---------- compare ---------- */
    .compare-sec { background: linear-gradient(180deg, transparent, var(--sand) 30%, var(--sand)); }
    .compare { margin: 34px auto 0; max-width: 960px; background: #fff; border-radius: 26px; border: 1px solid var(--line); overflow: hidden; box-shadow: var(--shadow-md); }
    .ch, .cr { display: grid; grid-template-columns: 1fr 1.3fr 1.3fr; }
    .ch > span, .cr > span { padding: 16px 20px; display: flex; align-items: center; gap: 10px; }
    .ch { font-weight: 700; font-family: var(--serif); font-size: 18px; }
    .ch .us { background: var(--green-800); color: #fff; border-radius: 0 0 0 0; }
    .ch .us img { border-radius: 50%; background: #fff; }
    .ch .them { color: var(--muted); }
    .cr { border-top: 1px solid var(--line); }
    .ck { font-weight: 700; color: var(--green-800); font-size: 14.5px; }
    .cr .us { background: #f2f8f3; font-weight: 500; }
    .cr .them { color: var(--muted); }
    .cr:hover .us { background: #e7f2ea; }
    .yes, .no { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; flex: none; }
    .yes { background: var(--ok); color: #fff; }
    .no { background: #f3e3df; color: var(--red); }

    /* ---------- process ---------- */
    .process-sec { background: var(--green-900); color: #fff; position: relative; overflow: hidden; }
    .process-sec::before { content: ''; position: absolute; inset: 0; background: radial-gradient(50% 60% at 100% 0%, rgba(217,164,65,.18), transparent 70%); }
    .process-sec .wrap { position: relative; }
    .process-sec .section-title { color: #fff; }
    .process { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-top: 34px; counter-reset: s; }
    .step-img { position: relative; border-radius: 20px; overflow: hidden; aspect-ratio: 1; box-shadow: 0 0 0 1px rgba(240,205,127,.25); }
    .step-img::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, rgba(16,36,25,.55)); }
    .step-img img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s; }
    .step:hover .step-img img { transform: scale(1.07); }
    .step-img span { position: absolute; left: 12px; top: 12px; z-index: 1; background: var(--gold-500); color: var(--green-900); font-weight: 800; border-radius: 10px; padding: 4px 9px; font-size: 13px; }
    .step h3 { margin-top: 14px; font-size: 20px; color: var(--gold-300); }
    .step p { opacity: .78; font-size: 14.5px; margin-top: 4px; }

    /* ---------- numbers ---------- */
    .numbers { background: linear-gradient(100deg, #c48d2c, #e2b257 45%, #f0cd7f 70%, #d9a441); color: var(--green-900); padding: 34px 0; position: relative; overflow: hidden; }
    .numbers::before { content: ''; position: absolute; inset: 0; background-image: radial-gradient(rgba(255,255,255,.25) 1px, transparent 1px); background-size: 18px 18px; }
    .ngrid { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; text-align: center; }
    .ngrid > div + div { border-left: 1px solid rgba(16,36,25,.18); }
    .ngrid b { display: block; font-family: var(--serif); font-size: clamp(34px, 4.5vw, 52px); line-height: 1; }
    .ngrid b small { font-size: .55em; margin-left: 2px; vertical-align: super; }
    .ngrid > div > span { font-weight: 600; font-size: 14px; opacity: .85; }

    /* ---------- how ---------- */
    .how { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin-top: 34px; position: relative; }
    .how::before { content: ''; position: absolute; top: 54px; left: 16%; right: 16%; border-top: 2px dashed var(--gold-300); }
    .how > div { background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 28px 26px; position: relative; text-align: center; transition: transform .25s, box-shadow .25s; }
    .how > div:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }
    .hn { position: absolute; top: 14px; right: 18px; font-family: var(--serif); font-size: 46px; line-height: 1; color: var(--gold-100); font-weight: 700; }
    .hi { width: 58px; height: 58px; margin: 0 auto 14px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(160deg, var(--green-600), var(--green-800)); color: var(--gold-300); position: relative; box-shadow: 0 0 0 6px #fff, 0 0 0 7px var(--gold-300); }
    .how h3 { font-size: 21px; color: var(--green-800); }
    .how p { color: var(--muted); margin-top: 6px; }

    /* ---------- reviews ---------- */
    .reviews-sec { background: var(--sand); }
    .rev-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
    .score { display: flex; align-items: center; gap: 12px; background: #fff; padding: 12px 18px; border-radius: 18px; box-shadow: var(--shadow-sm); }
    .score b { font-family: var(--serif); font-size: 40px; color: var(--green-700); }
    .score span { color: var(--gold-500); font-size: 18px; }
    .score small { display: block; color: var(--muted); font-size: 12.5px; }
    .reviews { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 30px; }
    .reviews figure { margin: 0; padding: 26px 24px 22px; display: flex; flex-direction: column; gap: 12px; position: relative; transition: transform .25s, box-shadow .25s; }
    .reviews figure:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }
    .qmark { position: absolute; right: 18px; top: 16px; color: var(--gold-100); }
    .qmark ::ng-deep path { fill: currentColor; }
    .stars { color: var(--gold-500); letter-spacing: 2px; }
    blockquote { margin: 0; font-size: 15.5px; color: #3c392f; flex: 1; }
    figcaption { display: flex; align-items: center; gap: 10px; font-weight: 600; border-top: 1px dashed var(--line); padding-top: 14px; }
    figcaption small { color: var(--muted); font-weight: 400; margin-left: auto; font-size: 12.5px; }
    .av { width: 36px; height: 36px; border-radius: 50%; background: linear-gradient(160deg, var(--green-600), var(--green-800)); color: var(--gold-300); display: grid; place-items: center; }

    /* ---------- faq ---------- */
    .faq-wrap { display: grid; grid-template-columns: .9fr 1.1fr; gap: 50px; }
    .faq details { border: 1px solid var(--line); background: #fff; border-radius: 16px; padding: 16px 18px; margin-bottom: 10px; transition: box-shadow .2s, border-color .2s; }
    .faq details[open] { border-color: var(--gold-300); box-shadow: var(--shadow-sm); }
    .faq summary { cursor: pointer; font-weight: 600; font-size: 16.5px; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .faq summary::-webkit-details-marker { display: none; }
    .faq summary::after { content: '+'; flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--gold-100); display: grid; place-items: center; font-size: 20px; color: var(--gold-600); transition: transform .25s, background .25s; }
    .faq details[open] summary::after { transform: rotate(45deg); background: var(--green-700); color: #fff; }
    .faq p { color: var(--muted); margin-top: 10px; }

    /* ---------- bulk ---------- */
    .bulk { position: relative; overflow: hidden; background: radial-gradient(60% 120% at 100% 0%, rgba(217,164,65,.35), transparent 60%), linear-gradient(120deg, var(--green-700), var(--green-900)); color: #fff; border-radius: 28px; padding: 44px 46px; display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 30px; }
    .bulk::after { content: ''; position: absolute; right: -60px; bottom: -80px; width: 260px; height: 260px; border-radius: 50%; border: 2px solid rgba(240,205,127,.25); box-shadow: 0 0 0 30px rgba(240,205,127,.06), 0 0 0 60px rgba(240,205,127,.04); }
    .bulk > * { position: relative; z-index: 1; }
    .eyebrow.light { color: var(--gold-300); margin-bottom: 8px; }
    .bulk h2 { font-size: clamp(24px, 3vw, 34px); }
    .bulk p { opacity: .8; margin-top: 6px; }
    .bulk-cta { display: flex; gap: 10px; flex-wrap: wrap; }
    .call-btn { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.25); }

    @media (max-width: 1000px) {
      .grid { grid-template-columns: repeat(2, 1fr); }
      .stage { display: none; }
      .story, .faq-wrap { grid-template-columns: 1fr; gap: 34px; }
      .process, .promise-grid { grid-template-columns: repeat(2, 1fr); }
      .reviews { grid-template-columns: 1fr; }
      .finder { grid-template-columns: 1fr; }
      .uses { grid-template-columns: repeat(3, 1fr); }
      .uses button { flex-direction: column; text-align: center; gap: 6px; font-size: 13.5px; padding: 10px 6px; }
      .uses button:hover { transform: none; }
    }
    @media (max-width: 720px) {
      .hero { padding: 18px 0 150px; }
      .hero-copy p { display: none; }
      h1 { margin-bottom: 12px; }
      .hero-cta { display: none; }
      .trust span:nth-child(n+2) { display: none; }
      .saints { margin-bottom: 10px; }
      .saints img { width: 30px; height: 30px; }
      .shop { margin-top: -138px; }
      .shop-head { flex-wrap: wrap; align-items: center; gap: 10px; }
      .shop-head h2 { font-size: 24px; }
      .shop-head p { font-size: 13px; }
      .view-toggle button { padding: 7px 11px; font-size: 13px; }
      .grid { grid-template-columns: 1fr; gap: 16px; }
      .qhead { display: none; }
      .qrow { grid-template-columns: 1fr auto; grid-template-areas: 'n n' 's p' 'a a'; padding: 12px 14px; row-gap: 8px; }
      .qrow > :nth-child(1) { grid-area: n; }
      .qrow > :nth-child(2) { grid-area: s; }
      .qrow > :nth-child(3) { grid-area: p; justify-self: end; }
      .qrow > :nth-child(4) { grid-area: a; justify-self: stretch; }
      .add { width: 100%; }
      .wa-strip { flex-wrap: wrap; }
      .gallery-sec { padding: 56px 0 10px; }
      .track figure { width: 220px; height: 160px; }
      .track figure.tall { width: 140px; height: 186px; }
      .wa-txt { flex-basis: calc(100% - 60px); }
      .wa-strip .btn { width: 100%; }
      .promise-grid { gap: 16px 12px; }
      .promise-grid .ic { width: 44px; height: 44px; }
      .promise-grid b { font-size: 16px; }
      .promise-grid small { font-size: 12.5px; }
      .finder { padding: 10px; border-radius: 22px; }
      .uses { grid-template-columns: repeat(3, 1fr); padding: 6px; gap: 4px; }
      .uses button { font-size: 12.5px; padding: 8px 4px; }
      .ui { width: 34px; height: 34px; }
      .mgrid { grid-template-columns: 1fr; }
      .mcard { flex-direction: row; }
      .mimg { width: 112px; aspect-ratio: auto; flex: none; }
      .ticks { grid-template-columns: 1fr; }
      .story-img::before { inset: -10px 10px 52px -10px; }
      .ch, .cr { grid-template-columns: 1fr 1fr; }
      .ch > span:first-child { display: none; }
      .ck { grid-column: 1 / -1; padding: 12px 14px 0 !important; font-size: 12px !important; text-transform: uppercase; letter-spacing: .08em; }
      .cr { border-top: 1px solid var(--line); }
      .cr .us { background: transparent; }
      .ch > span, .cr > span { padding: 10px 14px; font-size: 13.5px; align-items: flex-start; }
      .ch { font-size: 15px; }
      .ch .us img { display: none; }
      .ngrid { grid-template-columns: repeat(2, 1fr); row-gap: 24px; }
      .ngrid > div:nth-child(3) { border-left: 0; }
      .how { grid-template-columns: 1fr; }
      .how::before { display: none; }
      .rev-head { flex-direction: column; align-items: flex-start; }
      .faq summary { font-size: 15.5px; }
      .bulk { flex-direction: column; align-items: flex-start; padding: 30px 24px; border-radius: 22px; }
      .since { right: 10px; padding: 10px 14px; }
    }
  `],
})
export class HomePage implements OnInit {
  private api = inject(ApiService);
  i18n = inject(I18nService);
  tx = this.i18n.dict(EN, KN);
  cart = inject(CartService);
  site = SITE;
  shop = SHOP;
  wa = waLink;

  products = signal<Product[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  view = signal<'cards' | 'list'>('cards');

  /** Three cans for the hero showcase, best seller in the middle. */
  /** Process photos mixed with the product shots, for the moving strip. */
  gallery = computed(() => {
    const steps = this.tx().steps;
    const local = ['/img/01-seed-selection.webp', '/img/02-slow-grinding.webp', '/img/03-natural-filtering.webp', '/img/04-oil-collection.webp']
      .map((src, i) => ({ src, alt: steps[i]?.t ?? '', tall: false }));
    const cans = this.products().filter(hasPhoto).map(p => ({ src: new CdnPipe().transform(p.variants[0]?.imageUrl || p.imageUrl, 220), alt: this.i18n.product(p).name, tall: true }));
    const out: { src: string; alt: string; tall: boolean }[] = [];
    for (let i = 0; i < Math.max(local.length, cans.length); i++) {
      if (local[i]) out.push(local[i]);
      if (cans[i]) out.push(cans[i]);
    }
    return out;
  });

  heroCans = computed(() => {
    // Real photos first; the best seller (first in the list) goes in the middle.
    const all = this.products();
    const p = [...all.filter(hasPhoto), ...all.filter(x => !hasPhoto(x))];
    return p.length >= 3 ? [p[1], p[0], p[2]] : [];
  });

  /** Gold oil drops drifting up through the hero. */
  sparks = Array.from({ length: 14 }, (_, i) => ({
    x: 40 + ((i * 37) % 58), d: -(i * 1.3) % 9, t: 7 + ((i * 5) % 6), z: 5 + ((i * 3) % 6),
  }));

  uses: Use[] = [
    { k: 'fry', i: 'flame', slugs: ['groundnut-oil', 'sunflower-oil'] },
    { k: 'daily', i: 'pan', slugs: ['groundnut-oil', 'sunflower-oil', 'safflower-oil'] },
    { k: 'pickle', i: 'jar', slugs: ['gingelly-sesame-oil', 'mustard-oil'] },
    { k: 'light', i: 'salad', slugs: ['safflower-oil', 'sunflower-oil'] },
    { k: 'coastal', i: 'palm', slugs: ['coconut-oil'] },
    { k: 'pooja', i: 'lamp', slugs: ['gingelly-sesame-oil', 'coconut-oil'] },
  ];
  /** Selected use stored by key, so the choice survives a language switch. */
  useKey = signal<UseKey>('fry');
  matches = computed(() => {
    const bySlug = new Map(this.products().map(p => [p.slug, p]));
    const use = this.uses.find(u => u.k === this.useKey()) ?? this.uses[0];
    return use.slugs.map(s => bySlug.get(s)).filter((p): p is Product => !!p);
  });

  /** Real customer words: kept in the original English in both languages. */
  reviews = [
    { n: 'Jayashree Manjunath', q: 'Siddaganga Oil Mill products maintain high quality with consistent aroma and rich flavour. The oils are pure, free from adulteration, and offered at a reasonable price.' },
    { n: 'Dakshina Murthy', q: 'Highly recommended for pure groundnut oil and other oils. Good price (wholesale price) and an environment friendly person. No plastic.' },
    { n: 'Vijaya Shankar', q: "I've been using the groundnut oil for two years. The quality is good, the price is very affordable and the staff are friendly. I recommend everyone buy here." },
  ];

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.api.loadProducts().subscribe({
      next: p => {
        this.products.set(p);
        this.cart.syncPrices(p);
        this.loading.set(false);
      },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }

  pickUse(u: Use) { this.useKey.set(u.k); }
  firstInStock(p: Product) { return p.variants.find(v => v.inStock) ?? null; }
  fromPrice(p: Product) { return Math.min(...p.variants.map(v => v.price)); }
}
