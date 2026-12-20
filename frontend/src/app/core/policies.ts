/**
 * Store policies required by PhonePe and Razorpay (and Indian e-commerce rules).
 * Business facts marked in the README as "owner to confirm" should be checked
 * by the mill before going live. Update LAST_UPDATED whenever the text changes,
 * and update the Kannada copy (POLICIES_KN, LAST_UPDATED_KN) to match.
 */
import { SHOP } from './models';

export const LAST_UPDATED = '20 December 2026';

export interface PolicySection { h: string; p: string[]; }
export interface Policy { slug: string; title: string; intro: string; sections: PolicySection[]; }

const contactLine = `Swavalambi Siddaganga Oil Mill, ${SHOP.address}. Phone: ${SHOP.phone}. Email: ${SHOP.email}.`;

export const POLICIES: Policy[] = [
  {
    slug: 'refund',
    title: 'Refund & Cancellation Policy',
    intro: 'We want every can of oil to reach you fresh and intact. This policy explains when you can cancel an order, return it, and how refunds work.',
    sections: [
      {
        h: 'Cancelling an order',
        p: [
          'You can cancel a paid order free of charge any time before it is dispatched. Call or WhatsApp us on ' + SHOP.phone + ' with your order number.',
          'Once an order has been dispatched (status "Out for delivery"), it cannot be cancelled.',
          'We may cancel an order if a product is out of stock, the delivery address is outside our service area, or the order looks fraudulent. In that case you receive a full refund.',
        ],
      },
      {
        h: 'Returns and replacements',
        p: [
          'Because edible oil is a food product, we cannot accept returns of opened cans or returns because of a change of mind or taste preference.',
          'We will replace the product or refund you in full if the can arrives damaged or leaking, the seal is broken, you received the wrong product or size, or an item is missing.',
          'Please report the problem within 48 hours of delivery, with your order number and clear photos or a short video of the can and its label. Keep the can and its packing until the issue is resolved.',
          'Natural sediment at the bottom of the can is normal for wood-pressed, unrefined oil and is not a defect.',
        ],
      },
      {
        h: 'How refunds are paid',
        p: [
          'Approved refunds are made to the original payment method (the same UPI account, card, bank account or wallet). We do not refund in cash.',
          'We start the refund within 2 business days of approving it. The money normally reaches your account within 5–7 business days after that, depending on your bank.',
          'Delivery charges are refunded when the order is cancelled by us, or when the refund is because of damage or a wrong or missing item.',
        ],
      },
      {
        h: 'Failed or duplicate payments',
        p: [
          'If money was debited but your order was not confirmed, the payment is either confirmed automatically or refunded to you by our payment partner (PhonePe or Razorpay), usually within 5–7 business days.',
          'If you were charged twice for the same order, contact us and we will refund the extra payment in full.',
        ],
      },
      { h: 'Contact', p: [contactLine] },
    ],
  },
  {
    slug: 'shipping',
    title: 'Shipping & Delivery Policy',
    intro: 'We press in small batches and dispatch fresh. Here is how and when your order reaches you.',
    sections: [
      {
        h: 'Where we deliver',
        p: [
          'We deliver to Tumakuru city and nearby areas, and to other locations in Karnataka. For deliveries outside Karnataka, please contact us before ordering.',
        ],
      },
      {
        h: 'Dispatch and delivery times',
        p: [
          'Orders are packed and dispatched within 24 hours of payment (orders placed on Sundays or public holidays are dispatched the next working day).',
          'Tumakuru city and nearby areas: usually 1–2 days after payment.',
          'Other places in Karnataka: usually 3–5 business days after dispatch.',
          'These are estimates. Weather, strikes, festivals or courier delays can occasionally add time. We will keep you informed if your order is delayed.',
        ],
      },
      {
        h: 'Delivery charges',
        p: [
          'Delivery is free on orders of ₹2,500 or more. Below that, a flat delivery charge of ₹99 applies. The exact charge is shown at checkout before you pay.',
        ],
      },
      {
        h: 'Tracking your order',
        p: [
          'You can follow your order on the Track order page using your order number and mobile number. We may also call or WhatsApp you to confirm the delivery time.',
        ],
      },
      {
        h: 'At the time of delivery',
        p: [
          'Please check that the cans are sealed and not leaking before accepting them. If anything is wrong, take photos and tell us within 48 hours (see our Refund & Cancellation Policy).',
          'If nobody is available at the address after two delivery attempts, we will contact you to reschedule. Further attempts may carry an extra delivery charge.',
        ],
      },
      { h: 'Contact', p: [contactLine] },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    intro: 'This policy explains what personal information we collect when you use this website, how we use it, and the choices you have.',
    sections: [
      {
        h: 'What we collect',
        p: [
          'When you place an order: your name, mobile number, email address (optional), delivery address, pincode, delivery notes and the items you ordered.',
          'When you send an enquiry: your name, mobile number and message.',
          'When you use the "Ask us" assistant: it answers on your own device. If it cannot answer, we keep the question for up to 30 days to improve it, with phone numbers and email addresses hidden. If you use the mic, your browser or phone (for example Google or Apple) turns your voice into text under its own privacy policy. We do not receive or keep recordings.',
          'When you review an oil: your rating, message and any photos you add. The shop shows them with your first name and town only, after we have checked them. Ask us any time to take your review down.',
          'We do not collect or store your card number, UPI PIN, bank login or other payment credentials. Payments are processed by PhonePe and Razorpay, both RBI-authorised, PCI-DSS compliant payment gateways. We only receive a payment reference number, the payment method type (for example "UPI") and the payment status.',
        ],
      },
      {
        h: 'How we use it',
        p: [
          'To process, deliver and support your order; to contact you about your order or enquiry by phone, SMS or WhatsApp; to issue refunds; and to keep the records required by tax and accounting law.',
          'We do not send marketing messages unless you ask us to, and we never sell or rent your personal information.',
        ],
      },
      {
        h: 'Who we share it with',
        p: [
          'PhonePe and Razorpay, to process your payment, and our delivery staff or courier partner, to deliver your order. They receive only what they need for that purpose.',
          'WhatsApp and our SMS provider, if we ask you for a review after delivery: your mobile number, first name and order number.',
          'Government authorities, if the law requires it.',
        ],
      },
      {
        h: 'Information stored on your device',
        p: [
          'This website saves your cart and your checkout details (name, phone, address) in your browser\'s local storage, so they are pre-filled next time. This data stays on your device. You can remove it by clearing your browser\'s site data.',
          'We do not use advertising or tracking cookies. The PhonePe and Razorpay payment pages may set their own cookies needed for secure payment.',
        ],
      },
      {
        h: 'How long we keep it and how we protect it',
        p: [
          'Order records are kept for as long as tax and accounting law requires (generally 8 years). Enquiries are kept for up to 2 years.',
          'Data is sent over encrypted connections (HTTPS) and only authorised mill staff can see orders.',
        ],
      },
      {
        h: 'Your rights',
        p: [
          'You can ask us to show, correct or delete your personal information, except records we must keep by law. Contact us using the details below and we will respond within 30 days.',
        ],
      },
      {
        h: 'Grievance contact',
        p: [
          'If you have any concern about how your data is handled, contact us: ' + contactLine,
        ],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    intro: 'These terms apply when you browse this website or buy from Swavalambi Siddaganga Oil Mill. By placing an order, you agree to them.',
    sections: [
      {
        h: 'About us',
        p: ['This website is run by Swavalambi Siddaganga Oil Mill, a wood-pressed edible oil mill. ' + contactLine],
      },
      {
        h: 'Products',
        p: [
          'Our oils are wood-pressed and unrefined. Colour, aroma, thickness and natural sediment can vary slightly from batch to batch. This is natural and not a defect.',
          'Product photos are for illustration. The can, label and colour you receive may differ slightly.',
          'Store oil in a cool, dry place away from sunlight. Please read the label for ingredients and best-before date.',
        ],
      },
      {
        h: 'Prices and payment',
        p: [
          'All prices are in Indian Rupees and include applicable taxes. Delivery charges, if any, are shown at checkout before you pay.',
          'Orders must be paid online at checkout through PhonePe or Razorpay (UPI, cards, net banking or wallets). We do not offer cash on delivery.',
          'We may change prices at any time, but the price you pay is the one shown at checkout when you place the order.',
          'If a price is shown wrongly because of an obvious error, we may cancel the order and give you a full refund.',
        ],
      },
      {
        h: 'Orders',
        p: [
          'An order is confirmed only after your payment is successful and verified. You will see an order number on the confirmation page.',
          'Please give a correct name, mobile number and address. We are not responsible for delays or failed delivery caused by incorrect details.',
          'For bulk or wholesale quantities (more than 50 cans of one item), please use the bulk enquiry form.',
        ],
      },
      {
        h: 'Delivery, cancellation and refunds',
        p: [
          'Delivery is covered by our Shipping & Delivery Policy. Cancellations, returns and refunds are covered by our Refund & Cancellation Policy. Both form part of these terms.',
        ],
      },
      {
        h: 'Limitation of liability',
        p: [
          'To the extent allowed by law, our total liability for any order is limited to the amount you paid for that order. We are not liable for indirect losses, or for delays caused by events outside our control such as natural disasters, strikes or courier failures.',
        ],
      },
      {
        h: 'Use of this website',
        p: [
          'Do not misuse the website, try to access other customers\' information, or place false orders. The text, photos, logo and design on this website belong to Swavalambi Siddaganga Oil Mill and may not be copied without permission.',
        ],
      },
      {
        h: 'Governing law',
        p: [
          'These terms are governed by the laws of India. Any dispute will be subject to the courts at Tumakuru, Karnataka.',
          'We may update these terms from time to time. The version on this page at the time of your order applies to that order.',
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Kannada version. A faithful translation of POLICIES above, same slugs and
// structure. Keep it in step whenever the English text changes.
// ---------------------------------------------------------------------------

export const LAST_UPDATED_KN = '20 ಡಿಸೆಂಬರ್ 2026';

/** Shown at the top of every Kannada policy page. */
export const KN_POLICY_NOTE = 'ಈ ಪುಟದ ಕನ್ನಡ ಅನುವಾದ ನಿಮ್ಮ ಅನುಕೂಲಕ್ಕಾಗಿ. ಯಾವುದೇ ವ್ಯತ್ಯಾಸವಿದ್ದಲ್ಲಿ ಇಂಗ್ಲಿಷ್ ಆವೃತ್ತಿಯೇ ಅಂತಿಮ.';

const ADDRESS_KN = 'ಸ್ಮಾಲ್ ಸಿಟಿ ಕ್ಲಬ್ ರಸ್ತೆ ಹತ್ತಿರ, ಶಿರಾ ಗೇಟ್, ಟೂಡಾ ಲೇಔಟ್, ತುಮಕೂರು, ಕರ್ನಾಟಕ 572106';
const contactLineKn = `ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ, ${ADDRESS_KN}. ಫೋನ್: ${SHOP.phone}. ಇಮೇಲ್: ${SHOP.email}.`;

export const POLICIES_KN: Policy[] = [
  {
    slug: 'refund',
    title: 'ರಿಫಂಡ್ ಮತ್ತು ರದ್ದತಿ ನೀತಿ',
    intro: 'ಪ್ರತಿ ಡಬ್ಬ ಎಣ್ಣೆಯೂ ತಾಜಾ ಮತ್ತು ಹಾನಿಯಿಲ್ಲದೆ ನಿಮ್ಮನ್ನು ತಲುಪಬೇಕು ಎಂಬುದು ನಮ್ಮ ಆಶಯ. ನೀವು ಯಾವಾಗ ಆರ್ಡರ್ ರದ್ದುಮಾಡಬಹುದು, ಹಿಂದಿರುಗಿಸಬಹುದು ಮತ್ತು ರಿಫಂಡ್ ಹೇಗೆ ನೀಡಲಾಗುತ್ತದೆ ಎಂಬುದನ್ನು ಈ ನೀತಿ ವಿವರಿಸುತ್ತದೆ.',
    sections: [
      {
        h: 'ಆರ್ಡರ್ ರದ್ದುಮಾಡುವುದು',
        p: [
          'ಪಾವತಿಸಿದ ಆರ್ಡರ್ ಅನ್ನು ಅದು ಡಿಸ್ಪ್ಯಾಚ್ ಆಗುವ ಮೊದಲು ಯಾವಾಗ ಬೇಕಾದರೂ ಯಾವುದೇ ಶುಲ್ಕವಿಲ್ಲದೆ ರದ್ದುಮಾಡಬಹುದು. ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ' + SHOP.phone + ' ಗೆ ಕರೆ ಅಥವಾ WhatsApp ಮಾಡಿ.',
          'ಆರ್ಡರ್ ಡಿಸ್ಪ್ಯಾಚ್ ಆದ ನಂತರ ("ಡೆಲಿವರಿಗೆ ಹೊರಟಿದೆ" ಸ್ಥಿತಿ) ಅದನ್ನು ರದ್ದುಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
          'ಉತ್ಪನ್ನ ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಇಲ್ಲದಿದ್ದರೆ, ಡೆಲಿವರಿ ವಿಳಾಸ ನಮ್ಮ ಸೇವಾ ಪ್ರದೇಶದ ಹೊರಗಿದ್ದರೆ, ಅಥವಾ ಆರ್ಡರ್ ವಂಚನೆಯಂತೆ ಕಂಡುಬಂದರೆ ನಾವು ಆರ್ಡರ್ ರದ್ದುಮಾಡಬಹುದು. ಅಂತಹ ಸಂದರ್ಭದಲ್ಲಿ ನಿಮಗೆ ಪೂರ್ಣ ರಿಫಂಡ್ ಸಿಗುತ್ತದೆ.',
        ],
      },
      {
        h: 'ಹಿಂದಿರುಗಿಸುವಿಕೆ ಮತ್ತು ಬದಲಿ',
        p: [
          'ಅಡುಗೆ ಎಣ್ಣೆ ಆಹಾರ ಉತ್ಪನ್ನವಾಗಿರುವುದರಿಂದ, ತೆರೆದ ಡಬ್ಬಗಳನ್ನು ಹಿಂದಿರುಗಿಸುವುದನ್ನು, ಅಥವಾ ಮನಸ್ಸು ಬದಲಾದ ಕಾರಣ ಅಥವಾ ರುಚಿ ಇಷ್ಟವಾಗದ ಕಾರಣಕ್ಕೆ ಹಿಂದಿರುಗಿಸುವುದನ್ನು ನಾವು ಸ್ವೀಕರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.',
          'ಡಬ್ಬ ಹಾನಿಗೊಂಡು ಅಥವಾ ಸೋರುತ್ತಾ ಬಂದರೆ, ಸೀಲ್ ಒಡೆದಿದ್ದರೆ, ನಿಮಗೆ ತಪ್ಪು ಉತ್ಪನ್ನ ಅಥವಾ ತಪ್ಪು ಅಳತೆ ಬಂದಿದ್ದರೆ, ಅಥವಾ ಯಾವುದಾದರೂ ವಸ್ತು ಕಾಣೆಯಾಗಿದ್ದರೆ, ನಾವು ಉತ್ಪನ್ನವನ್ನು ಬದಲಿಸಿ ಕೊಡುತ್ತೇವೆ ಅಥವಾ ನಿಮಗೆ ಪೂರ್ಣ ರಿಫಂಡ್ ನೀಡುತ್ತೇವೆ.',
          'ಡೆಲಿವರಿಯಾದ 48 ಗಂಟೆಗಳ ಒಳಗೆ, ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಡಬ್ಬ ಹಾಗೂ ಅದರ ಲೇಬಲ್‌ನ ಸ್ಪಷ್ಟ ಫೋಟೋಗಳು ಅಥವಾ ಚಿಕ್ಕ ವಿಡಿಯೋದೊಂದಿಗೆ ಸಮಸ್ಯೆಯನ್ನು ತಿಳಿಸಿ. ಸಮಸ್ಯೆ ಬಗೆಹರಿಯುವವರೆಗೆ ಡಬ್ಬ ಮತ್ತು ಅದರ ಪ್ಯಾಕಿಂಗ್ ಅನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ.',
          'ಡಬ್ಬದ ತಳದಲ್ಲಿ ನೈಸರ್ಗಿಕ ಮಡ್ಡಿ (ಸೆಡಿಮೆಂಟ್) ಇರುವುದು ಮರದ ಗಾಣದ, ರಿಫೈನ್ ಮಾಡದ ಎಣ್ಣೆಯಲ್ಲಿ ಸಹಜ; ಇದು ದೋಷವಲ್ಲ.',
        ],
      },
      {
        h: 'ರಿಫಂಡ್ ಹೇಗೆ ನೀಡಲಾಗುತ್ತದೆ',
        p: [
          'ಅನುಮೋದಿತ ರಿಫಂಡ್‌ಗಳನ್ನು ಮೂಲ ಪಾವತಿ ವಿಧಾನಕ್ಕೇ (ಅದೇ UPI ಖಾತೆ, ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ಖಾತೆ ಅಥವಾ ವಾಲೆಟ್) ನೀಡಲಾಗುತ್ತದೆ. ನಾವು ನಗದು ರೂಪದಲ್ಲಿ ರಿಫಂಡ್ ನೀಡುವುದಿಲ್ಲ.',
          'ರಿಫಂಡ್ ಅನುಮೋದಿಸಿದ 2 ಕೆಲಸದ ದಿನಗಳ ಒಳಗೆ ನಾವು ರಿಫಂಡ್ ಪ್ರಾರಂಭಿಸುತ್ತೇವೆ. ಅದಾದ ನಂತರ ಸಾಮಾನ್ಯವಾಗಿ 5–7 ಕೆಲಸದ ದಿನಗಳಲ್ಲಿ, ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಅನುಸಾರ, ಹಣ ನಿಮ್ಮ ಖಾತೆಗೆ ತಲುಪುತ್ತದೆ.',
          'ಆರ್ಡರ್ ಅನ್ನು ನಾವೇ ರದ್ದುಮಾಡಿದಾಗ, ಅಥವಾ ಹಾನಿ, ತಪ್ಪು ವಸ್ತು ಅಥವಾ ಕಾಣೆಯಾದ ವಸ್ತುವಿನ ಕಾರಣಕ್ಕೆ ರಿಫಂಡ್ ನೀಡುವಾಗ, ಡೆಲಿವರಿ ಶುಲ್ಕವನ್ನೂ ರಿಫಂಡ್ ಮಾಡಲಾಗುತ್ತದೆ.',
        ],
      },
      {
        h: 'ವಿಫಲ ಅಥವಾ ಎರಡು ಬಾರಿ ಆದ ಪಾವತಿಗಳು',
        p: [
          'ಹಣ ಕಡಿತವಾಗಿದ್ದು ನಿಮ್ಮ ಆರ್ಡರ್ ದೃಢಪಡದಿದ್ದರೆ, ಆ ಪಾವತಿ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ದೃಢಪಡುತ್ತದೆ, ಇಲ್ಲವೇ ನಮ್ಮ ಪಾವತಿ ಪಾಲುದಾರರು (PhonePe ಅಥವಾ Razorpay) ಸಾಮಾನ್ಯವಾಗಿ 5–7 ಕೆಲಸದ ದಿನಗಳಲ್ಲಿ ಅದನ್ನು ನಿಮಗೆ ರಿಫಂಡ್ ಮಾಡುತ್ತಾರೆ.',
          'ಒಂದೇ ಆರ್ಡರ್‌ಗೆ ನಿಮ್ಮಿಂದ ಎರಡು ಬಾರಿ ಹಣ ಕಡಿತವಾಗಿದ್ದರೆ, ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ; ಹೆಚ್ಚುವರಿ ಪಾವತಿಯನ್ನು ನಾವು ಪೂರ್ಣವಾಗಿ ರಿಫಂಡ್ ಮಾಡುತ್ತೇವೆ.',
        ],
      },
      { h: 'ಸಂಪರ್ಕ', p: [contactLineKn] },
    ],
  },
  {
    slug: 'shipping',
    title: 'ಶಿಪ್ಪಿಂಗ್ ಮತ್ತು ಡೆಲಿವರಿ ನೀತಿ',
    intro: 'ನಾವು ಸಣ್ಣ ಬ್ಯಾಚ್‌ಗಳಲ್ಲಿ ಎಣ್ಣೆ ತೆಗೆದು ತಾಜಾ ಆಗಿಯೇ ಕಳುಹಿಸುತ್ತೇವೆ. ನಿಮ್ಮ ಆರ್ಡರ್ ಹೇಗೆ ಮತ್ತು ಯಾವಾಗ ನಿಮ್ಮನ್ನು ತಲುಪುತ್ತದೆ ಎಂಬುದು ಇಲ್ಲಿದೆ.',
    sections: [
      {
        h: 'ನಾವು ಎಲ್ಲಿಗೆ ಡೆಲಿವರಿ ಮಾಡುತ್ತೇವೆ',
        p: [
          'ತುಮಕೂರು ನಗರ ಮತ್ತು ಸುತ್ತಮುತ್ತಲಿನ ಪ್ರದೇಶಗಳಿಗೆ, ಹಾಗೂ ಕರ್ನಾಟಕದ ಇತರ ಸ್ಥಳಗಳಿಗೆ ನಾವು ಡೆಲಿವರಿ ಮಾಡುತ್ತೇವೆ. ಕರ್ನಾಟಕದ ಹೊರಗೆ ಡೆಲಿವರಿಗಾಗಿ, ಆರ್ಡರ್ ಮಾಡುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.',
        ],
      },
      {
        h: 'ಡಿಸ್ಪ್ಯಾಚ್ ಮತ್ತು ಡೆಲಿವರಿ ಸಮಯ',
        p: [
          'ಪಾವತಿಯಾದ 24 ಗಂಟೆಗಳ ಒಳಗೆ ಆರ್ಡರ್‌ಗಳನ್ನು ಪ್ಯಾಕ್ ಮಾಡಿ ಡಿಸ್ಪ್ಯಾಚ್ ಮಾಡಲಾಗುತ್ತದೆ (ಭಾನುವಾರ ಅಥವಾ ಸಾರ್ವಜನಿಕ ರಜಾದಿನಗಳಲ್ಲಿ ಮಾಡಿದ ಆರ್ಡರ್‌ಗಳು ಮುಂದಿನ ಕೆಲಸದ ದಿನ ಡಿಸ್ಪ್ಯಾಚ್ ಆಗುತ್ತವೆ).',
          'ತುಮಕೂರು ನಗರ ಮತ್ತು ಸುತ್ತಮುತ್ತಲಿನ ಪ್ರದೇಶಗಳು: ಸಾಮಾನ್ಯವಾಗಿ ಪಾವತಿಯಾದ 1–2 ದಿನಗಳಲ್ಲಿ.',
          'ಕರ್ನಾಟಕದ ಇತರ ಸ್ಥಳಗಳು: ಸಾಮಾನ್ಯವಾಗಿ ಡಿಸ್ಪ್ಯಾಚ್ ಆದ 3–5 ಕೆಲಸದ ದಿನಗಳಲ್ಲಿ.',
          'ಇವು ಅಂದಾಜು ಸಮಯಗಳು. ಹವಾಮಾನ, ಮುಷ್ಕರ, ಹಬ್ಬಗಳು ಅಥವಾ ಕೊರಿಯರ್ ವಿಳಂಬದಿಂದ ಕೆಲವೊಮ್ಮೆ ಹೆಚ್ಚು ಸಮಯ ಹಿಡಿಯಬಹುದು. ನಿಮ್ಮ ಆರ್ಡರ್ ತಡವಾದರೆ ನಾವು ನಿಮಗೆ ತಿಳಿಸುತ್ತಿರುತ್ತೇವೆ.',
        ],
      },
      {
        h: 'ಡೆಲಿವರಿ ಶುಲ್ಕ',
        p: [
          '₹2,500 ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಡೆಲಿವರಿ ಉಚಿತ. ಅದಕ್ಕಿಂತ ಕಡಿಮೆ ಮೊತ್ತಕ್ಕೆ ₹99 ನಿಗದಿತ ಡೆಲಿವರಿ ಶುಲ್ಕ ಅನ್ವಯಿಸುತ್ತದೆ. ನಿಖರ ಶುಲ್ಕವನ್ನು ನೀವು ಪಾವತಿಸುವ ಮೊದಲು ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
        ],
      },
      {
        h: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡುವುದು',
        p: [
          'ನಿಮ್ಮ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಬಳಸಿ "ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್" ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ಆರ್ಡರ್ ಅನ್ನು ಗಮನಿಸಬಹುದು. ಡೆಲಿವರಿ ಸಮಯ ಖಚಿತಪಡಿಸಲು ನಾವು ನಿಮಗೆ ಕರೆ ಅಥವಾ WhatsApp ಸಹ ಮಾಡಬಹುದು.',
        ],
      },
      {
        h: 'ಡೆಲಿವರಿಯ ಸಮಯದಲ್ಲಿ',
        p: [
          'ಡಬ್ಬಗಳನ್ನು ಸ್ವೀಕರಿಸುವ ಮೊದಲು ಅವು ಸೀಲ್ ಆಗಿವೆಯೇ ಮತ್ತು ಸೋರುತ್ತಿಲ್ಲವೇ ಎಂದು ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ. ಏನಾದರೂ ಸಮಸ್ಯೆ ಇದ್ದರೆ, ಫೋಟೋ ತೆಗೆದು 48 ಗಂಟೆಗಳ ಒಳಗೆ ನಮಗೆ ತಿಳಿಸಿ (ನಮ್ಮ ರಿಫಂಡ್ ಮತ್ತು ರದ್ದತಿ ನೀತಿ ನೋಡಿ).',
          'ಎರಡು ಬಾರಿ ಡೆಲಿವರಿಗೆ ಪ್ರಯತ್ನಿಸಿದರೂ ವಿಳಾಸದಲ್ಲಿ ಯಾರೂ ಸಿಗದಿದ್ದರೆ, ಬೇರೆ ಸಮಯ ನಿಗದಿಪಡಿಸಲು ನಾವು ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತೇವೆ. ಮುಂದಿನ ಪ್ರಯತ್ನಗಳಿಗೆ ಹೆಚ್ಚುವರಿ ಡೆಲಿವರಿ ಶುಲ್ಕ ಅನ್ವಯಿಸಬಹುದು.',
        ],
      },
      { h: 'ಸಂಪರ್ಕ', p: [contactLineKn] },
    ],
  },
  {
    slug: 'privacy',
    title: 'ಗೌಪ್ಯತಾ ನೀತಿ',
    intro: 'ನೀವು ಈ ವೆಬ್‌ಸೈಟ್ ಬಳಸುವಾಗ ನಾವು ಯಾವ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ಸಂಗ್ರಹಿಸುತ್ತೇವೆ, ಅದನ್ನು ಹೇಗೆ ಬಳಸುತ್ತೇವೆ ಮತ್ತು ನಿಮಗಿರುವ ಆಯ್ಕೆಗಳನ್ನು ಈ ನೀತಿ ವಿವರಿಸುತ್ತದೆ.',
    sections: [
      {
        h: 'ನಾವು ಏನನ್ನು ಸಂಗ್ರಹಿಸುತ್ತೇವೆ',
        p: [
          'ನೀವು ಆರ್ಡರ್ ಮಾಡಿದಾಗ: ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, ಇಮೇಲ್ ವಿಳಾಸ (ಐಚ್ಛಿಕ), ಡೆಲಿವರಿ ವಿಳಾಸ, ಪಿನ್‌ಕೋಡ್, ಡೆಲಿವರಿ ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ನೀವು ಆರ್ಡರ್ ಮಾಡಿದ ವಸ್ತುಗಳು.',
          'ನೀವು ವಿಚಾರಣೆ ಕಳುಹಿಸಿದಾಗ: ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಸಂದೇಶ.',
          'ನೀವು "ಕೇಳಿ" ಸಹಾಯಕವನ್ನು ಬಳಸಿದಾಗ: ಅದು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉತ್ತರಿಸುತ್ತದೆ. ಉತ್ತರ ಗೊತ್ತಿಲ್ಲದಿದ್ದರೆ, ಅದನ್ನು ಸುಧಾರಿಸಲು ಆ ಪ್ರಶ್ನೆಯನ್ನು ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಇಮೇಲ್ ಮರೆಮಾಡಿ 30 ದಿನಗಳವರೆಗೆ ಇಡುತ್ತೇವೆ. ನೀವು ಮೈಕ್ ಬಳಸಿದರೆ, ನಿಮ್ಮ ಬ್ರೌಸರ್ ಅಥವಾ ಫೋನ್ (ಉದಾಹರಣೆಗೆ Google ಅಥವಾ Apple) ತನ್ನ ಗೌಪ್ಯತಾ ನೀತಿಯಂತೆ ಧ್ವನಿಯನ್ನು ಬರಹವಾಗಿ ಬದಲಿಸುತ್ತದೆ. ಧ್ವನಿ ನಮಗೆ ಬರುವುದಿಲ್ಲ, ನಾವು ಅದನ್ನು ಉಳಿಸುವುದೂ ಇಲ್ಲ.',
          'ನೀವು ಎಣ್ಣೆಯ ವಿಮರ್ಶೆ ಬರೆದಾಗ: ನಿಮ್ಮ ರೇಟಿಂಗ್, ಸಂದೇಶ ಮತ್ತು ನೀವು ಸೇರಿಸಿದ ಫೋಟೋಗಳು. ನಾವು ಪರಿಶೀಲಿಸಿದ ನಂತರ, ಅವು ನಿಮ್ಮ ಮೊದಲ ಹೆಸರು ಮತ್ತು ಊರಿನೊಂದಿಗೆ ಮಾತ್ರ ಅಂಗಡಿಯಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ. ನಿಮ್ಮ ವಿಮರ್ಶೆಯನ್ನು ತೆಗೆಯಲು ಯಾವಾಗ ಬೇಕಾದರೂ ಕೇಳಬಹುದು.',
          'ನಿಮ್ಮ ಕಾರ್ಡ್ ಸಂಖ್ಯೆ, UPI PIN, ಬ್ಯಾಂಕ್ ಲಾಗಿನ್ ಅಥವಾ ಇತರ ಪಾವತಿ ವಿವರಗಳನ್ನು ನಾವು ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ ಅಥವಾ ಉಳಿಸಿಕೊಳ್ಳುವುದಿಲ್ಲ. ಪಾವತಿಗಳನ್ನು PhonePe ಮತ್ತು Razorpay ನಿರ್ವಹಿಸುತ್ತವೆ; ಎರಡೂ RBI ಅಧಿಕೃತ, PCI-DSS ಅನುಸರಣೆಯ ಪಾವತಿ ಗೇಟ್‌ವೇಗಳು. ನಮಗೆ ಪಾವತಿ ರೆಫರೆನ್ಸ್ ಸಂಖ್ಯೆ, ಪಾವತಿ ವಿಧಾನದ ಪ್ರಕಾರ (ಉದಾಹರಣೆಗೆ "UPI") ಮತ್ತು ಪಾವತಿಯ ಸ್ಥಿತಿ ಮಾತ್ರ ಸಿಗುತ್ತದೆ.',
        ],
      },
      {
        h: 'ನಾವು ಅದನ್ನು ಹೇಗೆ ಬಳಸುತ್ತೇವೆ',
        p: [
          'ನಿಮ್ಮ ಆರ್ಡರ್ ಅನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು, ಡೆಲಿವರಿ ಮಾಡಲು ಮತ್ತು ಅದಕ್ಕೆ ಸಹಾಯ ನೀಡಲು; ನಿಮ್ಮ ಆರ್ಡರ್ ಅಥವಾ ವಿಚಾರಣೆಯ ಬಗ್ಗೆ ಫೋನ್, SMS ಅಥವಾ WhatsApp ಮೂಲಕ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಲು; ರಿಫಂಡ್ ನೀಡಲು; ಮತ್ತು ತೆರಿಗೆ ಹಾಗೂ ಲೆಕ್ಕಪತ್ರ ಕಾನೂನಿನ ಪ್ರಕಾರ ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳನ್ನು ಇಡಲು.',
          'ನೀವು ಕೇಳದ ಹೊರತು ನಾವು ಮಾರ್ಕೆಟಿಂಗ್ ಸಂದೇಶಗಳನ್ನು ಕಳುಹಿಸುವುದಿಲ್ಲ, ಮತ್ತು ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ಎಂದಿಗೂ ಮಾರುವುದಿಲ್ಲ ಅಥವಾ ಬಾಡಿಗೆಗೆ ನೀಡುವುದಿಲ್ಲ.',
        ],
      },
      {
        h: 'ನಾವು ಯಾರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳುತ್ತೇವೆ',
        p: [
          'ನಿಮ್ಮ ಪಾವತಿ ಪ್ರಕ್ರಿಯೆಗಾಗಿ PhonePe ಮತ್ತು Razorpay ಜೊತೆ, ಹಾಗೂ ನಿಮ್ಮ ಆರ್ಡರ್ ಡೆಲಿವರಿಗಾಗಿ ನಮ್ಮ ಡೆಲಿವರಿ ಸಿಬ್ಬಂದಿ ಅಥವಾ ಕೊರಿಯರ್ ಪಾಲುದಾರರ ಜೊತೆ. ಆ ಉದ್ದೇಶಕ್ಕೆ ಬೇಕಾದಷ್ಟು ಮಾಹಿತಿ ಮಾತ್ರ ಅವರಿಗೆ ಸಿಗುತ್ತದೆ.',
          'ಡೆಲಿವರಿ ನಂತರ ನಾವು ವಿಮರ್ಶೆ ಕೇಳಿದರೆ, WhatsApp ಮತ್ತು ನಮ್ಮ SMS ಸೇವಾದಾರರ ಜೊತೆ: ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, ಮೊದಲ ಹೆಸರು ಮತ್ತು ಆರ್ಡರ್ ಸಂಖ್ಯೆ.',
          'ಕಾನೂನು ಕಡ್ಡಾಯಗೊಳಿಸಿದರೆ, ಸರ್ಕಾರಿ ಅಧಿಕಾರಿಗಳ ಜೊತೆ.',
        ],
      },
      {
        h: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಉಳಿಸುವ ಮಾಹಿತಿ',
        p: [
          'ಮುಂದಿನ ಬಾರಿ ತಾನಾಗಿ ತುಂಬಿರಲಿ ಎಂದು, ಈ ವೆಬ್‌ಸೈಟ್ ನಿಮ್ಮ ಕಾರ್ಟ್ ಮತ್ತು ಚೆಕ್‌ಔಟ್ ವಿವರಗಳನ್ನು (ಹೆಸರು, ಫೋನ್, ವಿಳಾಸ) ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಲೋಕಲ್ ಸ್ಟೋರೇಜ್‌ನಲ್ಲಿ ಉಳಿಸುತ್ತದೆ. ಈ ಮಾಹಿತಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ. ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಸೈಟ್ ಡೇಟಾವನ್ನು ಅಳಿಸುವ ಮೂಲಕ ಇದನ್ನು ತೆಗೆದುಹಾಕಬಹುದು.',
          'ನಾವು ಜಾಹೀರಾತು ಅಥವಾ ಟ್ರ್ಯಾಕಿಂಗ್ ಕುಕೀಗಳನ್ನು ಬಳಸುವುದಿಲ್ಲ. ಸುರಕ್ಷಿತ ಪಾವತಿಗೆ ಅಗತ್ಯವಿರುವ ತಮ್ಮದೇ ಕುಕೀಗಳನ್ನು PhonePe ಮತ್ತು Razorpay ಪಾವತಿ ಪುಟಗಳು ಬಳಸಬಹುದು.',
        ],
      },
      {
        h: 'ನಾವು ಎಷ್ಟು ಕಾಲ ಇಡುತ್ತೇವೆ ಮತ್ತು ಹೇಗೆ ರಕ್ಷಿಸುತ್ತೇವೆ',
        p: [
          'ತೆರಿಗೆ ಮತ್ತು ಲೆಕ್ಕಪತ್ರ ಕಾನೂನು ಕೇಳುವಷ್ಟು ಕಾಲ (ಸಾಮಾನ್ಯವಾಗಿ 8 ವರ್ಷ) ಆರ್ಡರ್ ದಾಖಲೆಗಳನ್ನು ಇಡಲಾಗುತ್ತದೆ. ವಿಚಾರಣೆಗಳನ್ನು 2 ವರ್ಷಗಳವರೆಗೆ ಇಡಲಾಗುತ್ತದೆ.',
          'ಮಾಹಿತಿಯನ್ನು ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಿದ ಸಂಪರ್ಕದ (HTTPS) ಮೂಲಕ ಕಳುಹಿಸಲಾಗುತ್ತದೆ ಮತ್ತು ಅಧಿಕೃತ ಗಾಣದ ಸಿಬ್ಬಂದಿ ಮಾತ್ರ ಆರ್ಡರ್‌ಗಳನ್ನು ನೋಡಬಹುದು.',
        ],
      },
      {
        h: 'ನಿಮ್ಮ ಹಕ್ಕುಗಳು',
        p: [
          'ಕಾನೂನಿನ ಪ್ರಕಾರ ನಾವು ಇಡಲೇಬೇಕಾದ ದಾಖಲೆಗಳನ್ನು ಹೊರತುಪಡಿಸಿ, ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ತೋರಿಸಲು, ಸರಿಪಡಿಸಲು ಅಥವಾ ಅಳಿಸಲು ನೀವು ನಮ್ಮನ್ನು ಕೇಳಬಹುದು. ಕೆಳಗಿನ ವಿವರಗಳ ಮೂಲಕ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ; ನಾವು 30 ದಿನಗಳ ಒಳಗೆ ಉತ್ತರಿಸುತ್ತೇವೆ.',
        ],
      },
      {
        h: 'ಕುಂದುಕೊರತೆ ಸಂಪರ್ಕ',
        p: [
          'ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನಿರ್ವಹಿಸುವ ರೀತಿಯ ಬಗ್ಗೆ ಯಾವುದೇ ಕಳವಳವಿದ್ದರೆ, ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ: ' + contactLineKn,
        ],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
    intro: 'ನೀವು ಈ ವೆಬ್‌ಸೈಟ್ ನೋಡುವಾಗ ಅಥವಾ ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣದಿಂದ ಖರೀದಿಸುವಾಗ ಈ ನಿಯಮಗಳು ಅನ್ವಯಿಸುತ್ತವೆ. ಆರ್ಡರ್ ಮಾಡುವ ಮೂಲಕ ನೀವು ಇವುಗಳಿಗೆ ಒಪ್ಪುತ್ತೀರಿ.',
    sections: [
      {
        h: 'ನಮ್ಮ ಬಗ್ಗೆ',
        p: ['ಈ ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ಮರದ ಗಾಣದ ಅಡುಗೆ ಎಣ್ಣೆ ಘಟಕವಾದ ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣ ನಡೆಸುತ್ತದೆ. ' + contactLineKn],
      },
      {
        h: 'ಉತ್ಪನ್ನಗಳು',
        p: [
          'ನಮ್ಮ ಎಣ್ಣೆಗಳು ಮರದ ಗಾಣದಲ್ಲಿ ತೆಗೆದವು ಮತ್ತು ರಿಫೈನ್ ಮಾಡದವು. ಬಣ್ಣ, ಸುವಾಸನೆ, ಸಾಂದ್ರತೆ ಮತ್ತು ನೈಸರ್ಗಿಕ ಮಡ್ಡಿ ಒಂದು ಬ್ಯಾಚ್‌ನಿಂದ ಇನ್ನೊಂದಕ್ಕೆ ಸ್ವಲ್ಪ ಬದಲಾಗಬಹುದು. ಇದು ಸಹಜ, ದೋಷವಲ್ಲ.',
          'ಉತ್ಪನ್ನದ ಫೋಟೋಗಳು ಮಾದರಿಗಾಗಿ ಮಾತ್ರ. ನಿಮಗೆ ಬರುವ ಡಬ್ಬ, ಲೇಬಲ್ ಮತ್ತು ಬಣ್ಣ ಸ್ವಲ್ಪ ಬೇರೆಯಾಗಿರಬಹುದು.',
          'ಎಣ್ಣೆಯನ್ನು ಬಿಸಿಲಿನಿಂದ ದೂರ, ತಂಪಾದ ಮತ್ತು ಒಣ ಸ್ಥಳದಲ್ಲಿ ಇಡಿ. ಪದಾರ್ಥಗಳು ಮತ್ತು ಬೆಸ್ಟ್-ಬಿಫೋರ್ ದಿನಾಂಕಕ್ಕಾಗಿ ದಯವಿಟ್ಟು ಲೇಬಲ್ ಓದಿ.',
        ],
      },
      {
        h: 'ಬೆಲೆ ಮತ್ತು ಪಾವತಿ',
        p: [
          'ಎಲ್ಲ ಬೆಲೆಗಳು ಭಾರತೀಯ ರೂಪಾಯಿಗಳಲ್ಲಿವೆ ಮತ್ತು ಅನ್ವಯವಾಗುವ ತೆರಿಗೆಗಳನ್ನು ಒಳಗೊಂಡಿವೆ. ಡೆಲಿವರಿ ಶುಲ್ಕ ಇದ್ದರೆ, ಅದನ್ನು ನೀವು ಪಾವತಿಸುವ ಮೊದಲು ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
          'ಆರ್ಡರ್‌ಗಳಿಗೆ ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ PhonePe ಅಥವಾ Razorpay ಮೂಲಕ (UPI, ಕಾರ್ಡ್, ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್ ಅಥವಾ ವಾಲೆಟ್) ಆನ್‌ಲೈನ್‌ನಲ್ಲೇ ಪಾವತಿಸಬೇಕು. ನಾವು ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ ಸೌಲಭ್ಯ ನೀಡುವುದಿಲ್ಲ.',
          'ನಾವು ಯಾವಾಗ ಬೇಕಾದರೂ ಬೆಲೆಗಳನ್ನು ಬದಲಿಸಬಹುದು, ಆದರೆ ನೀವು ಆರ್ಡರ್ ಮಾಡುವಾಗ ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ ತೋರಿಸಿದ ಬೆಲೆಯನ್ನೇ ನೀವು ಪಾವತಿಸುತ್ತೀರಿ.',
          'ಸ್ಪಷ್ಟವಾದ ತಪ್ಪಿನಿಂದ ಬೆಲೆ ತಪ್ಪಾಗಿ ತೋರಿಸಲ್ಪಟ್ಟಿದ್ದರೆ, ನಾವು ಆರ್ಡರ್ ರದ್ದುಮಾಡಿ ನಿಮಗೆ ಪೂರ್ಣ ರಿಫಂಡ್ ನೀಡಬಹುದು.',
        ],
      },
      {
        h: 'ಆರ್ಡರ್‌ಗಳು',
        p: [
          'ನಿಮ್ಮ ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿ, ಪರಿಶೀಲನೆಯಾದ ನಂತರವೇ ಆರ್ಡರ್ ದೃಢಪಡುತ್ತದೆ. ದೃಢೀಕರಣ ಪುಟದಲ್ಲಿ ನಿಮಗೆ ಆರ್ಡರ್ ಸಂಖ್ಯೆ ಕಾಣುತ್ತದೆ.',
          'ದಯವಿಟ್ಟು ಸರಿಯಾದ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ವಿಳಾಸ ನೀಡಿ. ತಪ್ಪು ವಿವರಗಳಿಂದ ಆಗುವ ವಿಳಂಬ ಅಥವಾ ವಿಫಲ ಡೆಲಿವರಿಗೆ ನಾವು ಜವಾಬ್ದಾರರಲ್ಲ.',
          'ಬಲ್ಕ್ ಅಥವಾ ಸಗಟು ಪ್ರಮಾಣಗಳಿಗೆ (ಒಂದೇ ವಸ್ತುವಿನ 50ಕ್ಕಿಂತ ಹೆಚ್ಚು ಡಬ್ಬಗಳು), ದಯವಿಟ್ಟು ಬಲ್ಕ್ ವಿಚಾರಣೆ ಫಾರ್ಮ್ ಬಳಸಿ.',
        ],
      },
      {
        h: 'ಡೆಲಿವರಿ, ರದ್ದತಿ ಮತ್ತು ರಿಫಂಡ್',
        p: [
          'ಡೆಲಿವರಿಗೆ ನಮ್ಮ ಶಿಪ್ಪಿಂಗ್ ಮತ್ತು ಡೆಲಿವರಿ ನೀತಿ ಅನ್ವಯಿಸುತ್ತದೆ. ರದ್ದತಿ, ಹಿಂದಿರುಗಿಸುವಿಕೆ ಮತ್ತು ರಿಫಂಡ್‌ಗಳಿಗೆ ನಮ್ಮ ರಿಫಂಡ್ ಮತ್ತು ರದ್ದತಿ ನೀತಿ ಅನ್ವಯಿಸುತ್ತದೆ. ಇವೆರಡೂ ಈ ನಿಯಮಗಳ ಭಾಗವಾಗಿವೆ.',
        ],
      },
      {
        h: 'ಹೊಣೆಗಾರಿಕೆಯ ಮಿತಿ',
        p: [
          'ಕಾನೂನು ಅನುಮತಿಸುವ ಮಟ್ಟಿಗೆ, ಯಾವುದೇ ಆರ್ಡರ್‌ಗೆ ನಮ್ಮ ಒಟ್ಟು ಹೊಣೆಗಾರಿಕೆಯು ಆ ಆರ್ಡರ್‌ಗೆ ನೀವು ಪಾವತಿಸಿದ ಮೊತ್ತಕ್ಕೆ ಸೀಮಿತವಾಗಿರುತ್ತದೆ. ಪರೋಕ್ಷ ನಷ್ಟಗಳಿಗೆ, ಅಥವಾ ನೈಸರ್ಗಿಕ ವಿಕೋಪ, ಮುಷ್ಕರ ಅಥವಾ ಕೊರಿಯರ್ ವೈಫಲ್ಯದಂತಹ ನಮ್ಮ ನಿಯಂತ್ರಣ ಮೀರಿದ ಘಟನೆಗಳಿಂದ ಆಗುವ ವಿಳಂಬಕ್ಕೆ ನಾವು ಹೊಣೆಯಲ್ಲ.',
        ],
      },
      {
        h: 'ಈ ವೆಬ್‌ಸೈಟ್‌ನ ಬಳಕೆ',
        p: [
          'ವೆಬ್‌ಸೈಟ್ ಅನ್ನು ದುರುಪಯೋಗ ಮಾಡಬೇಡಿ, ಇತರ ಗ್ರಾಹಕರ ಮಾಹಿತಿಯನ್ನು ಪಡೆಯಲು ಪ್ರಯತ್ನಿಸಬೇಡಿ, ಅಥವಾ ಸುಳ್ಳು ಆರ್ಡರ್‌ಗಳನ್ನು ಮಾಡಬೇಡಿ. ಈ ವೆಬ್‌ಸೈಟ್‌ನ ಬರಹ, ಫೋಟೋಗಳು, ಲೋಗೋ ಮತ್ತು ವಿನ್ಯಾಸ ಸ್ವಾವಲಂಬಿ ಸಿದ್ಧಗಂಗಾ ಎಣ್ಣೆ ಗಾಣಕ್ಕೆ ಸೇರಿದ್ದು, ಅನುಮತಿ ಇಲ್ಲದೆ ನಕಲು ಮಾಡುವಂತಿಲ್ಲ.',
        ],
      },
      {
        h: 'ಅನ್ವಯವಾಗುವ ಕಾನೂನು',
        p: [
          'ಈ ನಿಯಮಗಳು ಭಾರತದ ಕಾನೂನುಗಳಿಗೆ ಒಳಪಟ್ಟಿವೆ. ಯಾವುದೇ ವಿವಾದವು ಕರ್ನಾಟಕದ ತುಮಕೂರಿನ ನ್ಯಾಯಾಲಯಗಳ ವ್ಯಾಪ್ತಿಗೆ ಒಳಪಡುತ್ತದೆ.',
          'ನಾವು ಕಾಲಕಾಲಕ್ಕೆ ಈ ನಿಯಮಗಳನ್ನು ಬದಲಿಸಬಹುದು. ನೀವು ಆರ್ಡರ್ ಮಾಡಿದ ಸಮಯದಲ್ಲಿ ಈ ಪುಟದಲ್ಲಿದ್ದ ಆವೃತ್ತಿಯೇ ಆ ಆರ್ಡರ್‌ಗೆ ಅನ್ವಯಿಸುತ್ತದೆ.',
        ],
      },
    ],
  },
];

/** Old site URLs (legal/returns, legal/cancellation, legal/cookies) map to these pages. */
export const POLICY_ALIASES: Record<string, string> = {
  returns: 'refund',
  cancellation: 'refund',
  cookies: 'privacy',
};
