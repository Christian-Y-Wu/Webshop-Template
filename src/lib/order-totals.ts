import { siteConfig } from '@/config/site';
import { applyDiscount, findDiscount } from '@/lib/discounts';

/* ==========================================================================
   ORDER TOTALS — one formula, used by both sides.

   The cart, the checkout summary and the payment provider all have to agree on
   what the buyer owes. They do, because they all call this: shipping and tax
   come from the store's settings (Admin Studio → Payments & checkout), and the
   discount is resolved against the configured codes rather than trusted from
   the request. The server recomputes totals before charging anything, so a
   tampered request can only change the quantities — never the price of them.
   ========================================================================== */

export interface TotalsInput {
  price: number;
  quantity: number;
}

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  /** The code that was actually applied (undefined when none matched). */
  discountCode?: string;
  discountDescription?: string;
  shipping: number;
  tax: number;
  total: number;
}

export function computeTotals(lines: TotalsInput[], discountCode?: string): OrderTotals {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const freeShipping = subtotal >= siteConfig.freeShippingThreshold || subtotal === 0;
  const shippingBase = freeShipping ? 0 : siteConfig.checkout.shippingFlatRate;

  const discount = discountCode ? findDiscount(discountCode) : undefined;
  const { shipping, discountAmount } = applyDiscount(subtotal, shippingBase, discount);

  const taxable = Math.max(0, subtotal - discountAmount);
  const tax = taxable * (siteConfig.checkout.taxRatePercent / 100);

  return {
    subtotal,
    discountAmount,
    discountCode: discount?.code,
    discountDescription: discount?.description,
    shipping,
    tax,
    total: taxable + shipping + tax,
  };
}
