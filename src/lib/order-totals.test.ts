import { describe, expect, it } from 'vitest';
import { siteConfig } from '@/config/site';
import { computeTotals } from './order-totals';

/* The checkout page and the payment providers both call computeTotals, and the
   server recomputes it before charging anything — so a bug here is a bug in
   what the customer is actually charged. */

const line = (price: number, quantity = 1) => ({ price, quantity });

describe('computeTotals', () => {
  it('sums the lines', () => {
    const { subtotal } = computeTotals([line(20, 2), line(5, 3)]);
    expect(subtotal).toBe(55);
  });

  it('charges flat shipping below the free-shipping threshold', () => {
    const under = computeTotals([line(siteConfig.freeShippingThreshold - 1)]);
    expect(under.shipping).toBe(siteConfig.checkout.shippingFlatRate);
  });

  it('gives free shipping at and above the threshold', () => {
    const at = computeTotals([line(siteConfig.freeShippingThreshold)]);
    expect(at.shipping).toBe(0);
  });

  it('charges no shipping on an empty cart', () => {
    expect(computeTotals([])).toMatchObject({ subtotal: 0, shipping: 0, total: 0 });
  });

  it('applies tax to the discounted subtotal, not the original', () => {
    const rate = siteConfig.checkout.taxRatePercent / 100;
    const { tax, discountAmount, subtotal } = computeTotals([line(100)], 'WELCOME10');
    expect(discountAmount).toBeGreaterThan(0);
    expect(tax).toBeCloseTo((subtotal - discountAmount) * rate, 6);
  });

  it('ignores a discount code that does not exist', () => {
    const { discountAmount, discountCode } = computeTotals([line(100)], 'NOT-A-REAL-CODE');
    expect(discountAmount).toBe(0);
    expect(discountCode).toBeUndefined();
  });

  it('reports the canonical code, not the casing the shopper typed', () => {
    const { discountCode } = computeTotals([line(100)], 'welcome10');
    expect(discountCode).toBe('WELCOME10');
  });

  it('adds up: total = subtotal − discount + shipping + tax', () => {
    const t = computeTotals([line(40, 2)], 'FREESHIP');
    expect(t.total).toBeCloseTo(t.subtotal - t.discountAmount + t.shipping + t.tax, 6);
  });

  it('never returns a negative total', () => {
    const t = computeTotals([line(10)], 'WELCOME10');
    expect(t.total).toBeGreaterThanOrEqual(0);
  });
});
