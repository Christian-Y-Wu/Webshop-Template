import { NextRequest, NextResponse } from 'next/server';
import { siteConfig } from '@/config/site';
import { computeTotals } from '@/lib/order-totals';
import { startCheckout, type OrderLine } from '@/lib/payments';

/* ==========================================================================
   POST /api/checkout — hand the order to whichever payment provider the store
   has configured (Admin Studio → Payments & checkout).

   The route knows nothing about Stripe, PayPal or Mollie: it validates the
   cart, recomputes the money server-side, and calls `startCheckout`. Changing
   provider is a setting; see src/lib/payments/index.ts.

   What is trusted from the client: the titles and quantities in the cart.
   What is NOT: shipping, tax, the discount, or the total. Those are all
   recomputed here from the store's own settings, so a tampered request cannot
   invent a discount or pay less than the listed price.

   Line prices are still taken from the client — this is a frontend template
   with no order backend to look them up in (see README, "Connecting a real
   backend"). Wiring `lines` to a server-side product lookup is the one change
   that makes this route fully authoritative.
   ========================================================================== */

const MAX_LINES = 100;
const MAX_QUANTITY = 99;
const MAX_UNIT_PRICE = 100_000;

function sanitizeLines(input: unknown): OrderLine[] {
  if (!Array.isArray(input)) return [];
  return input
    .slice(0, MAX_LINES)
    .map((raw): OrderLine | null => {
      const line = raw as Record<string, unknown>;
      const title = typeof line?.title === 'string' ? line.title.slice(0, 200) : '';
      const price = typeof line?.price === 'number' && Number.isFinite(line.price) ? line.price : 0;
      const quantity =
        typeof line?.quantity === 'number' && Number.isInteger(line.quantity) ? line.quantity : 0;
      if (!title || price <= 0 || price > MAX_UNIT_PRICE || quantity <= 0 || quantity > MAX_QUANTITY) {
        return null;
      }
      return { title, price, quantity };
    })
    .filter((l): l is OrderLine => l !== null);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const lines = sanitizeLines(body?.lines);
  if (lines.length === 0) {
    return NextResponse.json({ error: 'empty_cart' }, { status: 400 });
  }

  const totals = computeTotals(
    lines,
    typeof body?.discountCode === 'string' ? body.discountCode : undefined,
  );

  const email =
    typeof body?.customerEmail === 'string' &&
    body.customerEmail.includes('@') &&
    body.customerEmail.length <= 254
      ? body.customerEmail
      : undefined;

  const outcome = await startCheckout({
    lines,
    ...totals,
    customerEmail: email,
    origin: req.nextUrl.origin,
  });

  switch (outcome.kind) {
    case 'redirect':
      return NextResponse.json({ url: outcome.url });

    case 'placed':
      return NextResponse.json({
        placed: true,
        reference: outcome.reference,
        instructions: outcome.instructions,
        // False means nobody was emailed — the studio's Launch Checklist says
        // the same thing, but the buyer's confirmation shouldn't imply it went
        // somewhere it didn't.
        delivered: outcome.delivered,
      });

    case 'unavailable':
      return NextResponse.json({
        error: 'not_configured',
        reason: outcome.reason,
        provider: outcome.provider,
        missing: outcome.missing,
        currency: siteConfig.defaultCurrency,
      });

    case 'error':
    default:
      return NextResponse.json({ error: 'provider_error', message: outcome.message }, { status: 502 });
  }
}
