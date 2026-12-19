import { Order, OrderStatus, SHOP } from '../../core/models';

/** What the customer is told at each step, in English and Kannada. */
const NEWS: Record<Exclude<OrderStatus, 'AWAITING_PAYMENT'>, [string, string]> = {
  PLACED: ['has been received. Thank you!', 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!'],
  CONFIRMED: ['is confirmed.', 'ದೃಢಪಟ್ಟಿದೆ.'],
  PACKED: ['is packed and will leave soon.', 'ಪ್ಯಾಕ್ ಆಗಿದೆ, ಶೀಘ್ರದಲ್ಲೇ ಹೊರಡಲಿದೆ.'],
  OUT_FOR_DELIVERY: ['is out for delivery.', 'ಡೆಲಿವರಿಗೆ ಹೊರಟಿದೆ.'],
  DELIVERED: ['has been delivered. Thank you!', 'ತಲುಪಿದೆ. ಧನ್ಯವಾದಗಳು!'],
  CANCELLED: [`has been cancelled. For any question, call ${SHOP.phone}.`, `ರದ್ದಾಗಿದೆ. ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ${SHOP.phone} ಗೆ ಕರೆ ಮಾಡಿ.`],
};

/** Opens WhatsApp to the customer with the current status typed in; the person at the mill presses send. Null while unpaid. */
export function statusMessageLink(o: Order): string | null {
  if (o.status === 'AWAITING_PAYMENT') return null;
  const [en, kn] = NEWS[o.status];
  const name = o.customerName.trim().split(/\s+/)[0];
  const text = `Namaste ${name}, your order ${o.orderNo} from ${SHOP.name} ${en}\n\nನಿಮ್ಮ ಆರ್ಡರ್ ${o.orderNo} ${kn}\n\nTrack / ಟ್ರ್ಯಾಕ್: ${location.origin}/track?no=${o.orderNo}`;
  return `https://wa.me/91${o.phone}?text=${encodeURIComponent(text)}`;
}
