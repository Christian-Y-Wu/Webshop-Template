'use client';

import { useEffect } from 'react';
import { useStore } from '@/components/providers/store-provider';
import { analytics } from '@/lib/analytics';

/**
 * Empties the cart once, on mount — used on the post-payment success page,
 * which is also the only moment the storefront knows a purchase completed,
 * so it records that too. The order total comes from the server (Stripe),
 * never from the client's cart, so a tampered cart can't skew the numbers.
 */
export function ClearCartOnMount({
  transactionId,
  value,
}: {
  transactionId?: string;
  value?: number;
}) {
  const { clearCart } = useStore();

  useEffect(() => {
    clearCart();
    if (transactionId) analytics.purchase(transactionId, value);
    // Intentionally runs once: clearCart's identity is stable, and we only
    // ever want this to fire on the initial mount of the success page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
