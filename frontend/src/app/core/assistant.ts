import type { Lang } from './i18n.service';
import { Product, SHOP, Variant } from './models';

/**
 * The shop assistant's answers. It runs in the customer's browser with plain word rules: no AI service and
 * no running cost. Prices and stock always come from the live catalogue passed in, never from this file.
 *
 * To teach it something new, add the words to a pattern in ASK and an answer in EN and KN. The dashboard's
 * Assistant tab lists what customers asked that it could not answer. Kannada patterns are matched after
 * invisible joiners are removed, so write them without any.
 */

/** What the assistant remembers between two questions. */
export interface Talk {
  /** The oil last talked about, so "5 litre" or "add it" makes sense. */
  slug?: string;
  /** It asked "which size?" and is waiting for the answer. */
  adding?: boolean;
  qty?: number;
}

export interface Shop {
  products: Product[];
  freeAbove: number;
  fee: number;
  /** A payment gateway is set up, so customers can pay on the website. */
  online: boolean;
}

export interface Answer {
  say: string;
  lang: Lang;
  talk: Talk;
  /** Oils to show with their prices and add buttons. */
  oils?: Product[];
  add?: { p: Product; v: Variant; qty: number };
  form?: 'track' | 'bulk';
  orderNo?: string;
  phone?: string;
  /** Show the Call and WhatsApp buttons. */
  contact?: boolean;
  cart?: boolean;
  link?: { text: string; path: string };
  /** Change the website's language. */
  setLang?: Lang;
  /** Not understood: the mill should see this question. */
  missed?: boolean;
}

const ASK = {
  toKannada: /\b(speak|talk|change|switch|reply).*kannada|^kannada( please)?$|ಕನ್ನಡದಲ್ಲಿ|^ಕನ್ನಡ$/,
  toEnglish: /\b(speak|talk|change|switch|reply).*english|^english( please)?$|ಇಂಗ್ಲಿಷ್ ?ನಲ್ಲಿ|^ಇಂಗ್ಲಿಷ್$/,
  payTrouble: /\b(debited|deducted|charged twice|paid twice|payment (has |is |was )?(failed|fail|stuck|pending)|money (gone|cut|went))|ಕಡಿತ|ಪಾವತಿ ವಿಫಲ|ಹಣ (ಕಟ್|ಹೋಯ್ತು|ಹೋಗಿದೆ)/,
  help: /\b(refund|return|replace|damage|leak|broken|wrong (item|oil|product|order|size)|complain|cancel)|ರಿಫಂಡ್|ವಾಪಸ್|ಹಿಂತಿರುಗಿ|ಹಾನಿ|ಸೋರ|ಒಡೆದ|ತಪ್ಪು|ದೂರು|ರದ್ದು|ಕ್ಯಾನ್ಸಲ್/,
  place: /\b(address|location|located|where (are|is) (you|your|the) ?(mill|shop|store)?|visit|directions?|google map|timings?|opening|closing|shop open|pick ?up)\b|ವಿಳಾಸ|(ಗಾಣ|ಅಂಗಡಿ|ಮಿಲ್|ನೀವು)\S* ಎಲ್ಲಿ|ಎಷ್ಟು ಗಂಟೆ|ಸಮಯ/,
  track: /\b(track|where.*order|order (status|number|no|id)|(my|nanna|nan) orders?|status|not (received|arrived|come|delivered))\b|ಟ್ರ್ಯಾಕ್|ಟ್ರಾಕ್|ಎಲ್ಲಿದೆ|ಎಲ್ಲಿ ಬಂದ|ನನ್ನ ಆರ್ಡರ್|ಆರ್ಡರ್ ಸ್ಥಿತಿ|ಬಂದಿಲ್ಲ|ಸ್ಥಿತಿ/,
  bulk: /\b(bulk|wholesale|hotel|cater|mess\b|restaurant|canteen|retail|dealer|distributor|wedding|marriage|large quantity)|ಬಲ್ಕ್|ಸಗಟು|ಹೋಟೆಲ್|ಕ್ಯಾಟರ|ಮೆಸ್|ಡೀಲರ್|ಮದುವೆ|ಸಮಾರಂಭ/,
  health: /\b(cure|diabet|cholest?erol|bp\b|blood pressure|weight|doctor|disease|cancer|allerg|pregnan|baby|medic|health|heart)|ಸಕ್ಕರೆ ಕಾಯಿಲೆ|ಮಧುಮೇಹ|ಕೊಲೆಸ್ಟ್ರಾಲ್|ರಕ್ತದೊತ್ತಡ|ಆರೋಗ್ಯ|ಕಾಯಿಲೆ|ರೋಗ|ಅಲರ್ಜಿ|ಗರ್ಭಿಣಿ|ಹೃದಯ|ಮಗುವಿ/,
  howTo: /\bhow (to|do i|do we|can i|can we) (order|buy|purchase|place)|ಹೇಗೆ (ಆರ್ಡರ್|ಖರೀದಿ)|(ಆರ್ಡರ್|ಖರೀದಿ).*ಹೇಗೆ/,
  delivery: /\b(deliver|shipping|courier|dispatch|how (long|many days))|ಡೆಲಿವರಿ|ತಲುಪ|ಎಷ್ಟು ದಿನ|ಕಳುಹಿಸ|ಕೊರಿಯರ್/,
  pay: /\b(pay|payments?|upi|gpay|google pay|phone ?pe|cards?|cod|cash|net ?banking)\b|ಪಾವತಿ|ಕ್ಯಾಶ್|ನಗದು|ಫೋನ್ ?ಪೇ|ಗೂಗಲ್ ಪೇ/,
  contact: /\b(human|real person|agent|call|phone number|mobile number|contact|talk to|speak to|customer care|whats ?app|owner)\b|ಕರೆ ಮಾಡ|ಫೋನ್ ನಂಬರ್|ಮಾತನಾಡ|ಮಾತಾಡ|ಸಂಪರ್ಕ|ವಾಟ್ಸ್ ?[ಆಅಯ]/,
  offer: /\b(offers?|discounts?|coupon|promo)\b|ರಿಯಾಯಿತಿ|ಆಫರ್|ಡಿಸ್ಕೌಂಟ್/,
  expiry: /\b(expir|shelf life|best before|how long.*(last|keep|good)|manufactur)|ಎಕ್ಸ್ಪೈರಿ|ಅವಧಿ|ಎಷ್ಟು ಕಾಲ|ಎಷ್ಟು ತಿಂಗಳು/,
  sediment: /\b(sediment|residue|cloudy|particles|settled|bottom)|ಮಡ್ಡಿ|ತಳದಲ್ಲಿ/,
  store: /\b(store|storage|storing|keep)\b|ಇಡಬೇಕು|ಇಡುವುದು|ಸಂಗ್ರಹ/,
  pure: /\b(pure|purity|refined?|chemicals?|natural|wood ?press|cold ?press|chekku|ghani|gana|adulterat|original|preservative)|ಶುದ್ಧ|ರಿಫೈನ್|ರಾಸಾಯನಿಕ|ಗಾಣದ|ಕಲಬೆರಕೆ|ಅಸಲಿ/,
  remove: /\b(remove|delete|don ?t|do not|no need|clear)\b|ಬೇಡ|ತೆಗೆದು ?ಹಾಕ|ತೆಗೆದು ?ಬಿಡ/,
  about: /\b(info|information|details?|about|tell|know|differen|compare|better)\b|ಮಾಹಿತಿ|ಬಗ್ಗೆ|ತಿಳಿ|ವ್ಯತ್ಯಾಸ/,
  add: /\b(add|buy|want|order|need|give|put|purchase|beku|bekithu|kodi|get me|send me|take)\b|ಬೇಕು|ಬೇಕಿತ್ತು|ಸೇರಿಸ|ಹಾಕಿ|ಕೊಡಿ|ಖರೀದಿ|ತಗೊ|ತೆಗೆದುಕೊ|ಆರ್ಡರ್/,
  price: /\b(prices?|cost|rates?|how much|mrp|bele|rupees|eshtu)\b|ಬೆಲೆ|ಎಷ್ಟು|ರೇಟ್|(^| )ದರ/,
  cheap: /\b(cheap|lowest|least|low price|budget)|ಅಗ್ಗ|ಕಡಿಮೆ/,
  list: /\b(all (the )?oils?|list|menu|(what|which) (all )?oils?|what.*(sell|have)|products|varieties|types)\b|ಯಾವ.* ಎಣ್ಣೆ|ಎಲ್ಲ.* ಎಣ್ಣೆ|ಎಣ್ಣೆಗಳು|ಎಣ್ಣೆಗಳ|ಪಟ್ಟಿ/,
  anyOil: /\b(oils?|enne|yenne)\b|ಎಣ್ಣೆ/,
  otherOil: /\b(olive|palm|castor|rice ?bran|almond|neem|soya|soybean|canola|ghee|vegetable oil|flax)|ತುಪ್ಪ|ಹರಳ|ಪಾಮ್|ಆಲಿವ್|ಬಾದಾಮಿ|ಬೇವಿನ/,
  cart: /\b(carts?|check ?out|basket)\b|ಕಾರ್ಟ್|ಚೆಕ್ ?[ಔಅ]/,
  it: /\b(it|this|that|same|one)\b|(^| )(ಇದು|ಅದು|ಇದನ್ನು|ಅದನ್ನು|ಅದೇ|ಇದೇ)( |$)/,
  hello: /^(hi+|hello|hey|namaste|namaskara?|good (morning|afternoon|evening))\b|ನಮಸ್ಕಾರ|ನಮಸ್ತೆ|ಹಲೋ|ಹಾಯ್/,
  thanks: /\b(thanks?|thank you|bye|ok(ay)?|great|super|dhanyavada)\b|ಧನ್ಯವಾದ|ಥ್ಯಾಂಕ್|ಸರಿ$/,
};

const OILS: Record<string, RegExp> = {
  'groundnut-oil': /\b(ground ?nut|pea ?nut|kadal[ae] ?kai|kadle ?kai|shenga)|ಕಡಲೆ|ಕಡ್ಲೆ|ಶೇಂಗಾ|ಗ್ರೌಂಡ್ ?ನಟ್/,
  'sunflower-oil': /\b(sun ?flower|surya ?kant[hi]+)|ಸೂರ್ಯ ?ಕಾಂತಿ|ಸನ್ ?ಫ್ಲವರ್/,
  'gingelly-sesame-oil': /\b(sesame|gingel|til\b|ellu|yellu|ellenne|yellenne)|ಎಳ್ಳ|ಎಳ್ಳು/,
  'safflower-oil': /\b(saff? ?flower|kusub[ei])|ಕುಸುಬ|ಕುಸುಬೆ/,
  'coconut-oil': /\b(coconut|kobbari|th?engina|copra)|ತೆಂಗಿನ|ಕೊಬ್ಬರಿ/,
  'mustard-oil': /\b(mustard|sas[iu]?ve|sarson)|ಸಾಸಿವೆ|ಸಾಸುವೆ/,
};

/** What each oil is good for, taken from the oils' own pages on this website. First one is the best match. */
const USES: { ask: RegExp; en: string; kn: string; oils: string[] }[] = [
  { ask: /\b(pickle|uppinakayi|marinad|north indian)|ಉಪ್ಪಿನ ?ಕಾಯಿ|ಉತ್ತರ ಭಾರತ/, en: 'pickles', kn: 'ಉಪ್ಪಿನಕಾಯಿಗೆ', oils: ['mustard-oil', 'gingelly-sesame-oil'] },
  { ask: /\b(lamp|diya|deepa|pooja|puja|temple|oil bath|massage|abhyanga)|ದೀಪ|ಪೂಜೆ|ಸ್ನಾನ|ಅಭ್ಯಂಗ|ಮಸಾಜ್/, en: 'lamps, pooja and oil baths', kn: 'ದೀಪ, ಪೂಜೆ ಮತ್ತು ಎಣ್ಣೆ ಸ್ನಾನಕ್ಕೆ', oils: ['gingelly-sesame-oil'] },
  { ask: /\b(hair|skin)|ಕೂದಲ|ಚರ್ಮ|ತಲೆಗೆ/, en: 'hair and skin', kn: 'ಕೂದಲು ಮತ್ತು ಚರ್ಮಕ್ಕೆ', oils: ['coconut-oil'] },
  { ask: /\b(sweets?|coastal|mangalore|kerala|fish)\b|ಸಿಹಿ|ಕರಾವಳಿ|ಮೀನು/, en: 'coastal cooking and sweets', kn: 'ಕರಾವಳಿ ಅಡುಗೆ ಮತ್ತು ಸಿಹಿತಿಂಡಿಗೆ', oils: ['coconut-oil'] },
  { ask: /\b(bak(e|ing)|cakes?|salads?)\b|ಬೇಕಿಂಗ್|ಕೇಕ್|ಸಲಾಡ್/, en: 'baking and salads', kn: 'ಬೇಕಿಂಗ್ ಮತ್ತು ಸಲಾಡ್‌ಗೆ', oils: ['sunflower-oil'] },
  { ask: /\b(rotis?|chapat)|ರೊಟ್ಟಿ|ಚಪಾತಿ/, en: 'rotis', kn: 'ರೊಟ್ಟಿಗೆ', oils: ['safflower-oil', 'groundnut-oil'] },
  { ask: /\b(deep ?fr|fry|fried|fries|bajji|bonda|pakod|poori|puris?\b|vada)|ಕರಿಯ|ಕರಿದ|ಹುರಿಯ|ಬಜ್ಜಿ|ಬೋಂಡಾ|ಪೂರಿ|ವಡೆ/, en: 'deep frying', kn: 'ಕರಿಯಲು', oils: ['groundnut-oil'] },
  { ask: /\b(tadka|oggarane|palya|chutney|dosa|sambar|curry)|ಒಗ್ಗರಣೆ|ಪಲ್ಯ|ಚಟ್ನಿ|ದೋಸೆ|ಸಾಂಬಾರ್|ಸಾರು/, en: 'tadka, palya and chutneys', kn: 'ಒಗ್ಗರಣೆ, ಪಲ್ಯ ಮತ್ತು ಚಟ್ನಿಗೆ', oils: ['groundnut-oil', 'sunflower-oil'] },
  { ask: /\b(daily|every ?day|regular|cooking|kitchen|light)\b|ದಿನನಿತ್ಯ|ಪ್ರತಿದಿನ|ದಿನಾ|ಅಡುಗೆ|ಅಡಿಗೆ|ಹಗುರ/, en: 'everyday cooking', kn: 'ದಿನನಿತ್ಯದ ಅಡುಗೆಗೆ', oils: ['sunflower-oil', 'groundnut-oil'] },
];

const NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20,
  ondu: 1, eradu: 2, mooru: 3, nalku: 4, aidu: 5, hattu: 10, hadinaidu: 15,
  'ಒಂದು': 1, 'ಎರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ಐದು': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಹತ್ತು': 10, 'ಹದಿನೈದು': 15, 'ಇಪ್ಪತ್ತು': 20,
};

const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const rs = (n: number) => fmt.format(n);

const EN = {
  and: ' and ',
  kannada: 'ಸರಿ, ಈಗ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡೋಣ.', english: 'Sure, let us talk in English.',
  payTrouble: 'Sorry about that. If money left your account but the order is not confirmed, it is confirmed or refunded automatically, usually within 5 to 7 business days. Check your order here, or message us.',
  help: 'Sorry for the trouble. We replace or refund cans that arrive damaged, leaking or wrong. Please send your order number and photos on WhatsApp within 48 hours of delivery. An order can be cancelled any time before it is dispatched.',
  refundPage: 'Refund policy', shippingPage: 'Delivery policy',
  place: `The mill is at ${SHOP.address}. Please call before you visit to check the timings. We deliver orders to your home.`, openMap: 'Open the map',
  track: 'Enter your order number and mobile number, and I will check.',
  bulk: 'Yes, we supply hotels, caterers and shops at wholesale prices. Leave your number and the mill will call you.',
  health: 'I cannot give health advice. Please ask your doctor which oil suits you. If you have a nut or seed allergy, speak to the mill before you order.',
  howTo: 'Choose an oil and size, tap Add, open your cart, and enter your address at checkout. You do not need an account.',
  delivery: (free: string, fee: string) => `Delivery is free on orders of ${free} or more. Below that it is ${fee}. Tumakuru usually takes 1 to 2 days, and the rest of Karnataka 3 to 5 business days. Outside Karnataka, please ask us first.`,
  pay: 'You can pay with PhonePe, Google Pay, any UPI app, card or net banking at checkout. We do not take cash on delivery.',
  noPay: 'Online payment is not open yet. Please order on WhatsApp and the mill will help you.',
  contact: `You can call the mill on ${SHOP.phone} or send a WhatsApp message.`,
  offer: (free: string) => `The prices you see already include our discount on the MRP, and delivery is free on orders of ${free} or more.`,
  expiry: 'The best before date is printed on each can. To know the date of the stock we have now, please ask the mill.',
  store: 'Keep the can closed, away from sunlight and the stove. A little sediment at the bottom is natural in unrefined oil.',
  pure: 'All our oils are wood pressed at low temperature and settle naturally. No chemicals, no refining, no bleaching.',
  remove: 'You can change or remove items in your cart.',
  which: (oil: string) => `Which size of ${oil} would you like?`,
  noSize: (asked: string, sizes: string) => `We do not have ${asked}. Our sizes are ${sizes}.`,
  added: (qty: number, oil: string, size: string, total: string) => `Added ${qty} ${qty > 1 ? 'cans' : 'can'} of ${oil} ${size}, ${total}. Anything else?`,
  soldOut: (oil: string) => `Sorry, ${oil} is sold out right now.`,
  soldOutSize: (oil: string, size: string) => `Sorry, ${oil} ${size} is sold out right now.`,
  price: (oil: string, sizes: string) => `${oil} is ${sizes}.`,
  size: (size: string, price: string) => `${price} for ${size}`,
  goodFor: (oil: string, use: string) => `Yes, ${oil} is good for ${use}.`,
  better: (use: string, oils: string) => `For ${use}, we suggest ${oils}.`,
  cheapest: (oil: string, size: string, price: string) => `Our lowest price now is ${oil}, ${size} for ${price}.`,
  list: 'Here are our oils with today\'s prices.',
  two: 'Here they are with today\'s prices.',
  other: 'We do not sell that. These are the oils we press.',
  loading: 'I cannot see the prices right now. Please try again in a minute, or message us on WhatsApp.',
  cart: 'Here is your cart.',
  hello: 'Namaste! Ask me about our oils, prices, delivery or your order.',
  thanks: 'Happy to help. Anything else?',
  missed: 'Sorry, I did not understand that. You can ask about prices, delivery or your order, or send your question to the mill on WhatsApp.',
};
const KN: typeof EN = {
  and: ' ಮತ್ತು ',
  kannada: 'ಸರಿ, ಈಗ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡೋಣ.', english: 'Sure, let us talk in English.',
  payTrouble: 'ಕ್ಷಮಿಸಿ. ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಹಣ ಕಡಿತವಾಗಿ ಆರ್ಡರ್ ದೃಢಪಡದಿದ್ದರೆ, ಅದು ತಾನಾಗಿಯೇ ದೃಢಪಡುತ್ತದೆ ಅಥವಾ ಸಾಮಾನ್ಯವಾಗಿ 5 ರಿಂದ 7 ಕೆಲಸದ ದಿನಗಳಲ್ಲಿ ಹಣ ವಾಪಸ್ ಬರುತ್ತದೆ. ನಿಮ್ಮ ಆರ್ಡರ್ ಇಲ್ಲಿ ನೋಡಿ, ಅಥವಾ ನಮಗೆ ಸಂದೇಶ ಕಳುಹಿಸಿ.',
  help: 'ತೊಂದರೆಗಾಗಿ ಕ್ಷಮಿಸಿ. ಹಾನಿಯಾದ, ಸೋರುತ್ತಿರುವ ಅಥವಾ ತಪ್ಪಾದ ಕ್ಯಾನ್ ಬಂದರೆ ಬದಲಿಸುತ್ತೇವೆ ಅಥವಾ ಹಣ ಹಿಂತಿರುಗಿಸುತ್ತೇವೆ. ತಲುಪಿದ 48 ಗಂಟೆಯೊಳಗೆ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಫೋಟೋಗಳನ್ನು ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ. ಕಳುಹಿಸುವ ಮೊದಲು ಆರ್ಡರ್ ಅನ್ನು ರದ್ದು ಮಾಡಬಹುದು.',
  refundPage: 'ರಿಫಂಡ್ ನೀತಿ', shippingPage: 'ಡೆಲಿವರಿ ನೀತಿ',
  place: 'ನಮ್ಮ ಗಾಣ ಇರುವುದು ಸ್ಮಾಲ್ ಸಿಟಿ ಕ್ಲಬ್ ರಸ್ತೆ ಹತ್ತಿರ, ಶಿರಾ ಗೇಟ್, ಟೂಡಾ ಲೇಔಟ್, ತುಮಕೂರು 572106. ಬರುವ ಮೊದಲು ಕರೆ ಮಾಡಿ ಸಮಯ ತಿಳಿದುಕೊಳ್ಳಿ. ಆರ್ಡರ್‌ಗಳನ್ನು ನಿಮ್ಮ ಮನೆಗೆ ತಲುಪಿಸುತ್ತೇವೆ.', openMap: 'ನಕ್ಷೆ ತೆರೆಯಿರಿ',
  track: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ, ನಾನು ನೋಡಿ ಹೇಳುತ್ತೇನೆ.',
  bulk: 'ಹೌದು, ಹೋಟೆಲ್, ಕ್ಯಾಟರರ್ ಮತ್ತು ಅಂಗಡಿಗಳಿಗೆ ಸಗಟು ಬೆಲೆಯಲ್ಲಿ ಕೊಡುತ್ತೇವೆ. ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಕೊಡಿ, ಗಾಣದಿಂದ ಕರೆ ಮಾಡುತ್ತಾರೆ.',
  health: 'ಆರೋಗ್ಯದ ಬಗ್ಗೆ ನಾನು ಸಲಹೆ ನೀಡಲು ಆಗುವುದಿಲ್ಲ. ನಿಮಗೆ ಯಾವ ಎಣ್ಣೆ ಸೂಕ್ತ ಎಂದು ವೈದ್ಯರನ್ನು ಕೇಳಿ. ಕಡಲೆಕಾಯಿ ಅಥವಾ ಬೀಜಗಳ ಅಲರ್ಜಿ ಇದ್ದರೆ, ಆರ್ಡರ್ ಮಾಡುವ ಮೊದಲು ಗಾಣದವರೊಂದಿಗೆ ಮಾತನಾಡಿ.',
  howTo: 'ಎಣ್ಣೆ ಮತ್ತು ಅಳತೆ ಆರಿಸಿ, "ಸೇರಿಸಿ" ಒತ್ತಿ, ಕಾರ್ಟ್ ತೆರೆದು, ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ ವಿಳಾಸ ನಮೂದಿಸಿ. ಖಾತೆ ಬೇಕಾಗಿಲ್ಲ.',
  delivery: (free, fee) => `${free} ಅಥವಾ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗೆ ಡೆಲಿವರಿ ಉಚಿತ. ಕಡಿಮೆ ಇದ್ದರೆ ${fee}. ತುಮಕೂರಿಗೆ ಸಾಮಾನ್ಯವಾಗಿ 1 ರಿಂದ 2 ದಿನ, ಕರ್ನಾಟಕದ ಇತರ ಊರುಗಳಿಗೆ 3 ರಿಂದ 5 ಕೆಲಸದ ದಿನ. ಕರ್ನಾಟಕದ ಹೊರಗೆ ಬೇಕಾದರೆ ಮೊದಲು ನಮ್ಮನ್ನು ಕೇಳಿ.`,
  pay: 'ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ PhonePe, Google Pay, ಯಾವುದೇ UPI ಆ್ಯಪ್, ಕಾರ್ಡ್ ಅಥವಾ ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್ ಮೂಲಕ ಪಾವತಿಸಬಹುದು. ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ ಇಲ್ಲ.',
  noPay: 'ಆನ್‌ಲೈನ್ ಪಾವತಿ ಇನ್ನೂ ಪ್ರಾರಂಭವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ, ಗಾಣದವರು ಸಹಾಯ ಮಾಡುತ್ತಾರೆ.',
  contact: `ಗಾಣಕ್ಕೆ ${SHOP.phone} ಗೆ ಕರೆ ಮಾಡಬಹುದು ಅಥವಾ ವಾಟ್ಸ್‌ಆ್ಯಪ್ ಸಂದೇಶ ಕಳುಹಿಸಬಹುದು.`,
  offer: free => `ನೀವು ನೋಡುವ ಬೆಲೆಯಲ್ಲಿ MRP ಮೇಲಿನ ರಿಯಾಯಿತಿ ಈಗಾಗಲೇ ಸೇರಿದೆ. ${free} ಅಥವಾ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗೆ ಡೆಲಿವರಿ ಉಚಿತ.`,
  expiry: 'ಬಳಸಬಹುದಾದ ಕೊನೆಯ ದಿನಾಂಕ ಪ್ರತಿ ಕ್ಯಾನ್ ಮೇಲೆ ಮುದ್ರಿಸಿರುತ್ತದೆ. ಈಗಿರುವ ಸ್ಟಾಕ್‌ನ ದಿನಾಂಕ ತಿಳಿಯಲು ಗಾಣದವರನ್ನು ಕೇಳಿ.',
  store: 'ಕ್ಯಾನ್ ಮುಚ್ಚಿಡಿ, ಬಿಸಿಲು ಮತ್ತು ಒಲೆಯಿಂದ ದೂರ ಇಡಿ. ತಳದಲ್ಲಿ ಸ್ವಲ್ಪ ಮಡ್ಡಿ ಇರುವುದು ರಿಫೈನ್ ಮಾಡದ ಎಣ್ಣೆಯಲ್ಲಿ ಸಹಜ.',
  pure: 'ನಮ್ಮ ಎಲ್ಲ ಎಣ್ಣೆಗಳನ್ನು ಕಡಿಮೆ ಉಷ್ಣತೆಯಲ್ಲಿ ಮರದ ಗಾಣದಲ್ಲಿ ತೆಗೆದು ಸಹಜವಾಗಿ ತಿಳಿಯಾಗಲು ಬಿಡುತ್ತೇವೆ. ರಾಸಾಯನಿಕವಿಲ್ಲ, ರಿಫೈನ್ ಇಲ್ಲ, ಬ್ಲೀಚ್ ಇಲ್ಲ.',
  remove: 'ಕಾರ್ಟ್‌ನಲ್ಲಿ ವಸ್ತುಗಳನ್ನು ಬದಲಿಸಬಹುದು ಅಥವಾ ತೆಗೆಯಬಹುದು.',
  which: oil => `${oil} ಯಾವ ಅಳತೆ ಬೇಕು?`,
  noSize: (asked, sizes) => `${asked} ಅಳತೆ ನಮ್ಮಲ್ಲಿ ಇಲ್ಲ. ${sizes} ಅಳತೆಗಳು ಇವೆ.`,
  added: (qty, oil, size, total) => `${oil} ${size}, ${qty} ಕ್ಯಾನ್ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿದ್ದೇನೆ. ಒಟ್ಟು ${total}. ಇನ್ನೇನಾದರೂ ಬೇಕೇ?`,
  soldOut: oil => `ಕ್ಷಮಿಸಿ, ${oil} ಈಗ ಖಾಲಿಯಾಗಿದೆ.`,
  soldOutSize: (oil, size) => `ಕ್ಷಮಿಸಿ, ${oil} ${size} ಈಗ ಖಾಲಿಯಾಗಿದೆ.`,
  price: (oil, sizes) => `${oil} ಬೆಲೆ: ${sizes}.`,
  size: (size, price) => `${size} ಗೆ ${price}`,
  goodFor: (oil, use) => `ಹೌದು, ${use} ${oil} ಸೂಕ್ತ.`,
  better: (use, oils) => `${use} ${oils} ಸೂಕ್ತ.`,
  cheapest: (oil, size, price) => `ಈಗ ಅತಿ ಕಡಿಮೆ ಬೆಲೆಯ ಎಣ್ಣೆ ${oil}, ${size} ಗೆ ${price}.`,
  list: 'ನಮ್ಮ ಎಣ್ಣೆಗಳು ಮತ್ತು ಇಂದಿನ ಬೆಲೆಗಳು ಇಲ್ಲಿವೆ.',
  two: 'ಇಂದಿನ ಬೆಲೆಗಳು ಇಲ್ಲಿವೆ.',
  other: 'ಅದು ನಮ್ಮಲ್ಲಿ ಇಲ್ಲ. ನಾವು ತೆಗೆಯುವ ಎಣ್ಣೆಗಳು ಇವು.',
  loading: 'ಈಗ ಬೆಲೆಗಳು ಕಾಣುತ್ತಿಲ್ಲ. ಒಂದು ನಿಮಿಷದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಿ.',
  cart: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಇಲ್ಲಿದೆ.',
  hello: 'ನಮಸ್ಕಾರ! ಎಣ್ಣೆ, ಬೆಲೆ, ಡೆಲಿವರಿ ಅಥವಾ ನಿಮ್ಮ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕೇಳಿ.',
  thanks: 'ಸಂತೋಷ. ಇನ್ನೇನಾದರೂ ಬೇಕೇ?',
  missed: 'ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ಬೆಲೆ, ಡೆಲಿವರಿ ಅಥವಾ ನಿಮ್ಮ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕೇಳಬಹುದು, ಅಥವಾ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ವಾಟ್ಸ್‌ಆ್ಯಪ್‌ನಲ್ಲಿ ಗಾಣಕ್ಕೆ ಕಳುಹಿಸಿ.',
};

/** Small letters, ordinary digits, number words as digits, no punctuation or invisible joiners. */
export function tidy(text: string): string {
  return text.normalize('NFC').toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/[೦-೯]/g, d => String(d.charCodeAt(0) - 0x0ce6))
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
    .split(' ').map(w => Object.hasOwn(NUMBERS, w) ? String(NUMBERS[w]) : w).join(' ');
}

/** Kannada letters are answered in Kannada; anything else in the website's language. */
export function langOf(text: string, site: Lang): Lang {
  return /[\u0c80-\u0cff]/.test(text) ? 'kn' : site;
}

export function oilName(p: Product, lang: Lang): string {
  return lang === 'kn' && p.nameKn ? p.nameKn : p.name;
}

function sizeName(size: string, lang: Lang): string {
  return size.replace(/^([\d.]+)\s*L$/i, lang === 'kn' ? '$1 ಲೀಟರ್' : '$1 litre');
}

/** Oils named in the text. A new oil added in the dashboard is found by its own name. */
function oilsIn(t: string, products: Product[]): Product[] {
  return products.filter(p => {
    if (OILS[p.slug]) return OILS[p.slug].test(t);
    const own = tidy(`${p.name} ${p.nameKn ?? ''}`).split(' ').filter(w => w.length > 3 && !/^(oils?|ಎಣ್ಣೆ)$/.test(w));
    return own.some(w => t.includes(w));
  });
}

/** Takes "2 cans of 5 litre" apart: litres 5, cans 2. */
function amounts(t: string, sizes: number[]): { litres?: number; qty?: number } {
  let litres: number | undefined;
  const rest = t.replace(/(\d+) ?(?:l|lt|ltrs?|lit\p{L}*|ಲೀ[\p{L}\p{M}]*|ಲಿ[\p{L}\p{M}]*)(?= |$)/gu, (_, n) => { litres ??= +n; return ' '; });
  const n = rest.match(/(?:^| )(\d{1,3})(?= |$|x)/)?.[1];
  let qty = n ? +n : undefined;
  // "groundnut 15": a bare number that is one of our sizes means the size.
  if (litres === undefined && qty && sizes.includes(qty) && !/\b(cans?|tins?|bottles?|pieces?)\b|ಕ್ಯಾನ್|ಡಬ್ಬ/.test(t)) { litres = qty; qty = undefined; }
  return { litres, qty: qty || undefined };
}

export function answer(text: string, site: Lang, shop: Shop, talk: Talk = {}): Answer {
  const lang = langOf(text, site);
  const s = lang === 'kn' ? KN : EN;
  const t = tidy(text);
  const is = (k: keyof typeof ASK) => ASK[k].test(t);
  const reply = (say: string, more: Partial<Answer> = {}): Answer => ({ say, lang, talk: {}, ...more });
  const name = (p: Product) => oilName(p, lang);
  const join = (l: string[]) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + s.and + l[l.length - 1];

  if (is('toKannada')) return { ...reply(KN.kannada), lang: 'kn', setLang: 'kn' };
  if (is('toEnglish')) return { ...reply(EN.english), lang: 'en', setLang: 'en' };

  // An order number, or a mobile number with hardly any other words, is about an order.
  const no = t.match(/\bsso ?(\d{6}) ?(\d{4})\b/);
  const orderNo = no ? `SSO-${no[1]}-${no[2]}` : undefined;
  const phone = t.replace(no?.[0] ?? '\0', ' ').replace(/(\d) (?=\d)/g, '$1').match(/(?:^|\D)(?:91|0)?([6-9]\d{9})(?!\d)/)?.[1];
  const words = t.split(' ').filter(w => !/\d/.test(w)).length;
  if (orderNo || (phone && words <= 3 && !is('bulk') && !is('contact'))) return reply(s.track, { form: 'track', orderNo, phone });

  const named = oilsIn(t, shop.products);
  const wants = is('add') && !is('remove') && !is('price') && !is('about');
  const buying = wants && named.length > 0;

  if (is('payTrouble')) return reply(s.payTrouble, { form: 'track', contact: true });
  if (is('help')) return reply(s.help, { contact: true, link: { text: s.refundPage, path: '/legal/refund' } });
  if (is('place')) return reply(s.place, { contact: true, link: { text: s.openMap, path: SHOP.mapsUrl } });
  if (is('track')) return reply(s.track, { form: 'track' });
  if (is('bulk')) return reply(s.bulk, { form: 'bulk', phone });
  if (is('health')) return reply(s.health, { contact: true });
  if (is('howTo')) return shop.online ? reply(s.howTo, { oils: named }) : reply(s.noPay, { contact: true });

  const use = USES.find(u => u.ask.test(t));
  if (!buying) {
    if (is('expiry')) return reply(s.expiry, { contact: true });
    if (is('delivery')) return reply(s.delivery(rs(shop.freeAbove), rs(shop.fee)), { link: { text: s.shippingPage, path: '/legal/shipping' } });
    if (is('pay')) return shop.online ? reply(s.pay, { cart: true }) : reply(s.noPay, { contact: true });
    if (is('contact')) return reply(s.contact, { contact: true });
    if (is('offer')) return reply(s.offer(rs(shop.freeAbove)), { oils: named });
    if (is('sediment') || is('store')) return reply(s.store);
    if (is('pure') && !is('price')) return reply(s.pure, { oils: named });
  }

  // "5 litre", "add it", "how much?" after talking about one oil.
  let oils = named;
  if (!oils.length && talk.slug && !is('list') && !is('cheap') && !is('otherOil') && !use) {
    const before = shop.products.filter(p => p.slug === talk.slug);
    const sized = amounts(t, (before[0]?.variants ?? []).map(v => v.litres));
    if (sized.litres || is('price') || (talk.adding && sized.qty) || (wants && (is('it') || sized.qty))) oils = before;
  }

  if (is('remove')) return reply(s.remove, { cart: true });
  if (!oils.length && is('cart')) return reply(s.cart, { cart: true });

  const aboutOils = oils.length > 0 || !!use || is('list') || is('price') || is('cheap') || is('otherOil') || (is('anyOil') && wants);
  if (aboutOils && !shop.products.length) return reply(s.loading, { contact: true });

  if (oils.length === 1) {
    const p = oils[0];
    const { litres, qty } = amounts(t, p.variants.map(v => v.litres));
    const said = (more: Partial<Answer> & { say: string }): Answer => reply(more.say, { oils: [p], talk: { slug: p.slug }, ...more });
    const count = qty ?? talk.qty ?? 1;
    const add = wants || (!!talk.adding && !named.length && !is('price') && !is('about'));
    if (add && count > 50) return reply(s.bulk, { form: 'bulk' });

    const stocked = p.variants.filter(v => v.inStock);
    if (!stocked.length) return said({ say: s.soldOut(name(p)) });
    const v = litres ? p.variants.find(x => x.litres === litres) : stocked.length === 1 && p.variants.length === 1 ? stocked[0] : undefined;
    const keep = { slug: p.slug, adding: add, qty: add ? qty ?? talk.qty : undefined };
    if (litres && !v) return said({ say: s.noSize(sizeName(`${litres}L`, lang), join(p.variants.map(x => sizeName(x.size, lang)))), talk: keep });
    if (v && !v.inStock) return said({ say: s.soldOutSize(name(p), sizeName(v.size, lang)) });
    if (add && v) return reply(s.added(count, name(p), sizeName(v.size, lang), rs(v.price * count)), { add: { p, v, qty: count }, cart: true, talk: { slug: p.slug } });
    if (add) return said({ say: s.which(name(p)), talk: keep });
    if (use && !is('price')) {
      if (use.oils.includes(p.slug)) return said({ say: s.goodFor(name(p), use[lang]) });
      const best = use.oils.map(x => shop.products.find(q => q.slug === x)).filter((x): x is Product => !!x);
      if (best.length) return reply(s.better(use[lang], join(best.map(name))), { oils: [...best, p] });
    }
    const shown = v ? [v] : stocked;
    return said({ say: s.price(name(p), join(shown.map(x => s.size(sizeName(x.size, lang), rs(x.price))))) });
  }
  if (oils.length > 1) return reply(s.two, { oils });

  if (is('otherOil')) return reply(s.other, { oils: shop.products, missed: true });
  if (is('cheap') && !use) {
    const all = shop.products.flatMap(p => p.variants.filter(v => v.inStock).map(v => ({ p, v }))).sort((a, b) => a.v.price - b.v.price);
    if (all.length) return reply(s.cheapest(name(all[0].p), sizeName(all[0].v.size, lang), rs(all[0].v.price)), { oils: [all[0].p], talk: { slug: all[0].p.slug } });
  }
  if (use) {
    const best = use.oils.map(x => shop.products.find(p => p.slug === x)).filter((p): p is Product => !!p);
    if (best.length) return reply(s.better(use[lang], join(best.map(name))), { oils: best, talk: best.length === 1 ? { slug: best[0].slug } : {} });
  }
  if (is('list') || is('price') || (is('anyOil') && wants)) return reply(s.list, { oils: shop.products });

  if (t.split(' ').length <= 4) {
    if (is('hello')) return reply(s.hello);
    if (is('thanks')) return reply(s.thanks);
  }
  return reply(s.missed, { contact: true, missed: !!t, talk });
}

/** The same words, ready to be read aloud: "₹1,400" becomes "1400 rupees". */
export function aloud(say: string, lang: Lang): string {
  return say.replace(/₹\s?([\d,]+)/g, (_, n: string) => `${n.replace(/,/g, '')} ${lang === 'kn' ? 'ರೂಪಾಯಿ' : 'rupees'}`)
    .replace(/\bSSO-(\d+)-(\d+)\b/g, (_, a: string, b: string) => [...(a + b)].join(' '));
}
