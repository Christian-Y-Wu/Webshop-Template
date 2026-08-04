import { NextRequest, NextResponse } from 'next/server';
import { paypalAccessToken, paypalApiBase } from '@/lib/payments';

/* ==========================================================================
   GET /api/checkout/return — where PayPal sends the buyer after approval.

   PayPal's flow is two-step: approving an order does NOT take the money, the
   merchant has to capture it. That capture happens here, and only then is the
   buyer forwarded to the success page. Skipping this route is the classic
   PayPal integration bug — a shop full of approved orders that were never paid.

   Stripe and Mollie capture on their side, so they redirect straight to
   /checkout/success and never touch this route.
   ========================================================================== */

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const provider = req.nextUrl.searchParams.get('provider');
  // PayPal appends the order id as `token`.
  const orderId = req.nextUrl.searchParams.get('token');

  if (provider !== 'paypal' || !orderId) {
    return NextResponse.redirect(`${origin}/checkout`);
  }

  const accessToken = await paypalAccessToken();
  if (!accessToken) {
    return NextResponse.redirect(`${origin}/checkout?payment=failed`);
  }

  try {
    const res = await fetch(`${paypalApiBase()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as { status?: string } | null;

    // 422 with ORDER_ALREADY_CAPTURED happens when a buyer refreshes the
    // return URL — that's a success from their point of view, not a failure.
    const captured = res.ok && data?.status === 'COMPLETED';
    const alreadyDone = res.status === 422 && JSON.stringify(data ?? {}).includes('ORDER_ALREADY_CAPTURED');

    if (!captured && !alreadyDone) {
      console.error(`[paypal] capture failed for ${orderId}: ${res.status}`);
      return NextResponse.redirect(`${origin}/checkout?payment=failed`);
    }
  } catch {
    return NextResponse.redirect(`${origin}/checkout?payment=failed`);
  }

  return NextResponse.redirect(`${origin}/checkout/success?order=${encodeURIComponent(orderId)}`);
}
