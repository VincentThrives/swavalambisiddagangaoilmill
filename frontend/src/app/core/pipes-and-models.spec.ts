import { CdnPipe } from './cdn.pipe';
import { InrPipe } from './inr.pipe';
import { oilArt } from './oil-art';
import { payMethodLabel, payOptionsFor, waLink, SHOP } from './models';

describe('CdnPipe', () => {
  const pipe = new CdnPipe();
  const cloud = 'https://res.cloudinary.com/yj4wptbz/image/upload/v1788698017/ss-oil-mill/products/x.jpg';

  it('asks Cloudinary for a resized, auto-format copy at double width', () => {
    expect(pipe.transform(cloud, 300))
      .toBe('https://res.cloudinary.com/yj4wptbz/image/upload/f_auto,q_auto,c_limit,w_600/v1788698017/ss-oil-mill/products/x.jpg');
  });

  it('leaves other image hosts untouched', () => {
    expect(pipe.transform('/img/story.webp', 300)).toBe('/img/story.webp');
    expect(pipe.transform('https://www.swavalambisiddagangaoilmill.com/logo.webp')).toBe('https://www.swavalambisiddagangaoilmill.com/logo.webp');
  });

  it('returns an empty string for a missing image', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});

describe('InrPipe', () => {
  const pipe = new InrPipe();
  it('formats rupees the Indian way, without paise', () => {
    expect(pipe.transform(1400)).toBe('₹1,400');
    expect(pipe.transform(125000)).toBe('₹1,25,000');
    expect(pipe.transform(99.6)).toBe('₹100');
  });
  it('treats a missing amount as zero', () => {
    expect(pipe.transform(null)).toBe('₹0');
  });
});

describe('payOptionsFor()', () => {
  it('lists PhonePe first, then Google Pay and cards through Razorpay', () => {
    expect(payOptionsFor(['PHONEPE', 'RAZORPAY'])).toEqual(['PHONEPE', 'GOOGLE_PAY', 'RAZORPAY']);
  });
  it('hides options whose gateway has no keys', () => {
    expect(payOptionsFor(['PHONEPE'])).toEqual(['PHONEPE']);
    expect(payOptionsFor(['RAZORPAY'])).toEqual(['GOOGLE_PAY', 'RAZORPAY']);
    expect(payOptionsFor([])).toEqual([]);
  });
});

describe('payMethodLabel()', () => {
  it('names the payment method', () => {
    expect(payMethodLabel('upi')).toBe('UPI');
    expect(payMethodLabel('netbanking')).toBe('Net banking');
    expect(payMethodLabel(null)).toBe('Online');
  });
});

describe('waLink()', () => {
  it('opens a WhatsApp chat with the mill and a safely encoded message', () => {
    const url = waLink('Hello & ನಮಸ್ಕಾರ\n2 cans');
    expect(url.startsWith(`https://wa.me/${SHOP.phoneIntl}?text=`)).toBeTrue();
    expect(decodeURIComponent(url.split('text=')[1])).toBe('Hello & ನಮಸ್ಕಾರ\n2 cans');
  });
});

describe('oilArt() stand-in for missing photos', () => {
  const svg = (url: string) => decodeURIComponent(url.split(',')[1]);

  it('draws a can carrying the oil\'s own English and Kannada names and size', () => {
    const url = oilArt({ name: 'Safflower Oil', nameKn: 'ಕುಸುಬೆ ಎಣ್ಣೆ', accent: '#e0b84f' }, '5L');
    expect(url.startsWith('data:image/svg+xml')).toBeTrue();
    expect(svg(url)).toContain('Safflower Oil');
    expect(svg(url)).toContain('ಕುಸುಬೆ ಎಣ್ಣೆ');
    expect(svg(url)).toContain('5L');
  });

  it('is used by the cdn pipe only when there is no photo', () => {
    const pipe = new CdnPipe();
    expect(pipe.transform(null, 300, 'ART')).toBe('ART');
    expect(pipe.transform('  ', 300, 'ART')).toBe('ART');
    expect(pipe.transform('/img/x.webp', 300, 'ART')).toBe('/img/x.webp');
  });

  it('escapes names safely', () => {
    expect(svg(oilArt({ name: 'A <b> & "C"' }))).toContain('A &lt;b&gt; &amp; &quot;C&quot;');
  });
});
