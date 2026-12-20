import { catalogue, product, variant } from '../../testing/fixtures';
import { Answer, Shop, Talk, aloud, answer } from './assistant';
import { Lang } from './i18n.service';

const SHOP_NOW: Shop = { products: catalogue(), freeAbove: 2500, fee: 99, online: true };
const ask = (q: string, site: Lang = 'en', talk: Talk = {}, shop = SHOP_NOW) => answer(q, site, shop, talk);

/** One word for what the assistant did, so many questions can be checked at a glance. */
function kind(a: Answer): string {
  if (a.missed && !a.oils) return 'missed';
  if (a.add) return `add ${a.add.qty} ${a.add.p.slug.split('-')[0]} ${a.add.v.size}`;
  if (a.form) return a.form;
  if (a.talk.adding) return 'which ' + a.talk.slug!.split('-')[0];
  if (a.link) return a.link.path.startsWith('http') ? 'map' : a.link.path.split('/').pop()!;
  if (a.oils?.length) return a.oils.length === SHOP_NOW.products.length ? 'all' : a.oils.map(p => p.slug.split('-')[0]).join(' ');
  if (a.cart) return 'cart';
  if (a.contact) return 'contact';
  return 'text';
}

describe('Shop assistant answers', () => {
  const QUESTIONS: [string, string][] = [
    // prices
    ['What is the price of groundnut oil?', 'groundnut'],
    ['peanut oil rate', 'groundnut'],
    ['how much is 5 litre coconut oil', 'coconut'],
    ['I want to know the price of sunflower oil', 'sunflower'],
    ['kadalekai enne bele eshtu', 'groundnut'],
    ['ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೆಲೆ ಎಷ್ಟು?', 'groundnut'],
    ['5 ಲೀಟರ್ ಎಳ್ಳೆಣ್ಣೆ ಬೆಲೆ ಎಷ್ಟು', 'gingelly'],
    ['ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ ದರ', 'sunflower'],
    ['ಕುಸುಬೆ ಎಣ್ಣೆ', 'safflower'],
    ['groundnut or sunflower which is better', 'groundnut sunflower'],
    ["Today's prices", 'all'],
    ['ಇಂದಿನ ಬೆಲೆ', 'all'],
    ['what oils do you have', 'all'],
    ['ಯಾವ ಎಣ್ಣೆ ಇದೆ', 'all'],
    ['I want oil', 'all'],
    ['which oil is cheapest', 'groundnut'],
    // adding
    ['add 2 cans of 5 litre groundnut oil', 'add 2 groundnut 5L'],
    ['I want fifteen litre coconut oil', 'add 1 coconut 15L'],
    ['buy mustard oil 5l', 'add 1 mustard 5L'],
    ['add groundnut 15', 'add 1 groundnut 15L'],
    ['5 ಲೀಟರ್ ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೇಕು', 'add 1 groundnut 5L'],
    ['ಹದಿನೈದು ಲೀಟರ್ ಕೊಬ್ಬರಿ ಎಣ್ಣೆ ಎರಡು ಕ್ಯಾನ್ ಕೊಡಿ', 'add 2 coconut 15L'],
    ['೫ ಲೀಟರ್ ಸಾಸಿವೆ ಎಣ್ಣೆ ಸೇರಿಸಿ', 'add 1 mustard 5L'],
    ['send me groundnut oil 5 litre home delivery', 'add 1 groundnut 5L'],
    ['I need sesame oil', 'which gingelly'],
    ['ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ ಬೇಕು', 'which sunflower'],
    ['add 10 litre groundnut oil', 'which groundnut'],
    ['I want 100 cans of groundnut oil', 'bulk'],
    ["I don't want groundnut oil", 'cart'],
    ['ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೇಡ', 'cart'],
    ['tell me about coconut oil', 'coconut'],
    // which oil for what
    ['Best oil for deep frying', 'groundnut'],
    ['ಕರಿಯಲು ಯಾವ ಎಣ್ಣೆ ಒಳ್ಳೆಯದು', 'groundnut'],
    ['oil for pickles', 'mustard gingelly'],
    ['ದೀಪಕ್ಕೆ ಯಾವ ಎಣ್ಣೆ', 'gingelly'],
    ['hair oil', 'coconut'],
    ['is groundnut oil good for frying', 'groundnut'],
    ['can I use sunflower oil for pooja lamp', 'gingelly sunflower'],
    ['ದಿನನಿತ್ಯದ ಅಡುಗೆಗೆ', 'sunflower groundnut'],
    // orders
    ['track my order', 'track'],
    ['where is my order', 'track'],
    ['order status', 'track'],
    ['ನನ್ನ ಆರ್ಡರ್ ಎಲ್ಲಿದೆ', 'track'],
    ['ಇನ್ನೂ ಬಂದಿಲ್ಲ', 'track'],
    ['SSO-261220-1234', 'track'],
    ['money debited but no order', 'track'],
    ['payment failed', 'track'],
    // help
    ['the can is leaking', 'refund'],
    ['I want a refund', 'refund'],
    ['cancel my order', 'refund'],
    ['ಹಣ ವಾಪಸ್ ಬೇಕು', 'refund'],
    ['Delivery charge', 'shipping'],
    ['do you deliver to Bengaluru', 'shipping'],
    ['ಡೆಲಿವರಿ ಶುಲ್ಕ', 'shipping'],
    ['ಎಷ್ಟು ದಿನ ಬೇಕು', 'shipping'],
    ['where is your shop', 'map'],
    ['ಗಾಣ ಎಲ್ಲಿದೆ', 'map'],
    ['Bulk order', 'bulk'],
    ['ಬಲ್ಕ್ ಆರ್ಡರ್', 'bulk'],
    ['I run a hotel and need oil every week', 'bulk'],
    ['cash on delivery', 'shipping'],
    ['can I pay with gpay', 'cart'],
    ['my cart', 'cart'],
    ['I want to talk to a person', 'contact'],
    ['which oil cures diabetes', 'contact'],
    ['ಸಕ್ಕರೆ ಕಾಯಿಲೆಗೆ ಯಾವ ಎಣ್ಣೆ', 'contact'],
    ['what is the shelf life', 'contact'],
    ['is it pure', 'text'],
    ['how should I store it', 'text'],
    ['any discount', 'text'],
    ['how do I order', 'text'],
    ['hello', 'text'],
    ['ನಮಸ್ಕಾರ', 'text'],
    ['thank you', 'text'],
    // unknown
    ['what is the weather tomorrow', 'missed'],
    ['ನಾಳೆ ಮಳೆ ಬರುತ್ತಾ', 'missed'],
    ['asdf', 'missed'],
  ];
  for (const [q, want] of QUESTIONS) {
    it(`"${q}" → ${want}`, () => {
      const a = ask(q);
      expect(kind(a)).toBe(want);
      expect(a.say).toBeTruthy();
      expect(a.lang).toBe(/[ಀ-೿]/.test(q) ? 'kn' : 'en');
    });
  }

  it('tells the live price, never one of its own', () => {
    const dear = { ...SHOP_NOW, products: [product({ variants: [variant({ price: 1777 })] })] };
    expect(ask('groundnut oil price', 'en', {}, dear).say).toBe('Groundnut Oil is ₹1,777 for 5 litre.');
    expect(ask('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೆಲೆ', 'en', {}, dear).say).toBe('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೆಲೆ: 5 ಲೀಟರ್ ಗೆ ₹1,777.');
    expect(ask('add 3 cans of 5 litre groundnut', 'en', {}, dear).say).toContain('₹5,331');
  });

  it('remembers the oil for the next question', () => {
    let a = ask('I need 2 cans of sesame oil');
    expect(a.say).toContain('Which size');
    a = ask('5 litre', 'en', a.talk);
    expect(kind(a)).toBe('add 2 gingelly 5L');
    a = ask('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೇಕು');
    expect(kind(ask('ಹದಿನೈದು ಲೀಟರ್', 'kn', a.talk))).toBe('add 1 groundnut 15L');
    a = ask('coconut oil');
    expect(kind(ask('how much is 15 litre', 'en', a.talk))).toBe('coconut');
    expect(kind(ask('add it', 'en', a.talk))).toBe('which coconut');
    expect(kind(ask('what oils do you have', 'en', a.talk))).toBe('all');
  });

  it('never adds a sold-out oil', () => {
    const [v5, v15] = [variant({ inStock: false }), variant({ id: 12, size: '15L', litres: 15 })];
    const shop = (variants: typeof v5[]) => ({ ...SHOP_NOW, products: [product({ variants })] });
    const one = ask('add 5 litre groundnut', 'en', {}, shop([v5, v15]));
    expect(one.add).toBeUndefined();
    expect(one.say).toContain('sold out');
    const none = ask('ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ ಬೇಕು', 'en', {}, shop([v5]));
    expect(none.add).toBeUndefined();
    expect(none.say).toContain('ಖಾಲಿ');
  });

  it('finds an oil added later in the dashboard by its own name', () => {
    const shop = { ...SHOP_NOW, products: [...catalogue(), product({ id: 9, slug: 'niger-oil', name: 'Niger Oil', nameKn: 'ಹುಚ್ಚೆಳ್ಳು ಎಣ್ಣೆ' })] };
    expect(ask('niger oil price', 'en', {}, shop).oils!.map(p => p.slug)).toEqual(['niger-oil']);
  });

  it('picks out the order number and mobile number', () => {
    const a = ask('status of sso 261220 1234, mobile +91 98450 12345');
    expect([a.orderNo, a.phone]).toEqual(['SSO-261220-1234', '9845012345']);
    expect(ask('98450 12345').phone).toBe('9845012345');
    expect(kind(ask('please call me on 9845012345'))).toBe('contact');
    expect(ask('do you sell ghee, my number is 9845012345').say).toContain('do not sell');
    expect(ask('bulk order call 9845012345').phone).toBe('9845012345');
  });

  it('gives no health promises, and warns about allergies', () => {
    const a = ask('is safflower good for heart patients');
    expect(a.say).toContain('ask your doctor');
    expect(a.say).toContain('allergy');
  });

  it('says so when an oil is not ours, and tells the mill', () => {
    const a = ask('do you have olive oil');
    expect(a.say).toContain('do not sell');
    expect(a.missed).toBeTrue();
  });

  it('while online payment is closed, sends customers to WhatsApp instead', () => {
    for (const q of ['how do I order', 'can I pay with gpay', 'ಆರ್ಡರ್ ಮಾಡುವುದು ಹೇಗೆ']) {
      expect(ask(q, 'en', {}, { ...SHOP_NOW, online: false }).contact).withContext(q).toBeTrue();
    }
  });

  it('admits it when the prices did not load', () => {
    const a = ask("today's prices", 'en', {}, { ...SHOP_NOW, products: [] });
    expect(a.say).toContain('cannot see the prices');
    expect(a.contact).toBeTrue();
  });

  it('changes the language when asked', () => {
    expect(ask('speak in kannada').setLang).toBe('kn');
    expect(ask('english', 'kn').setLang).toBe('en');
  });

  it('answers in the website\'s language when the letters do not tell', () => {
    expect(ask('kadalekai enne', 'kn').say).toContain('ಕಡಲೆಕಾಯಿ');
  });

  it('reads money and order numbers the way people say them', () => {
    expect(aloud('It is ₹1,400.', 'en')).toBe('It is 1400 rupees.');
    expect(aloud('₹4,200', 'kn')).toBe('4200 ರೂಪಾಯಿ');
    expect(aloud('Order SSO-261220-1234: Packed.', 'en')).toBe('Order 2 6 1 2 2 0 1 2 3 4: Packed.');
  });
});
