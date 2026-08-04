'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, ChevronLeft, Gift, Lock, ShieldCheck, Tag, Truck } from 'lucide-react';
import { useStore } from '@/components/providers/store-provider';
import { MediaImage } from '@/components/ui/media-image';
import { PaymentIcons } from '@/components/ui/payment-icons';
import { siteConfig } from '@/config/site';
import { PAYMENT_PROVIDER_CATALOG } from '@/config/settings-schema';
import { analytics } from '@/lib/analytics';
import { formatMoney } from '@/lib/utils';
import { findDiscount } from '@/lib/discounts';
import { computeTotals } from '@/lib/order-totals';

/** What the buyer is told about paying, per configured provider. */
const PAYMENT_NOTE: Record<string, string> = {
  stripe: 'Payment is processed securely by Stripe — you’ll be redirected to complete your purchase.',
  paypal: 'You’ll be redirected to PayPal to approve the payment, then straight back here.',
  mollie: 'You’ll be redirected to Mollie to pay by card, iDEAL, Bancontact or bank transfer.',
  paymentLink: 'You’ll be taken to our secure checkout page to complete the payment.',
  invoice: 'Place your order now and pay by bank transfer — we’ll send the details with your confirmation.',
  demo: 'This store is still in demo mode, so no payment is taken and no order is placed.',
};

interface PlacedOrder {
  reference: string;
  instructions: string;
  delivered: boolean;
}

export function CheckoutPageContent() {
  const { lines, subtotal, hydrated } = useStore();
  // Checkout always charges (and displays) in the store's base currency,
  // never the shopper's illustrative display currency — see the note on
  // siteConfig.currencies and src/app/api/checkout/route.ts.
  const currency = siteConfig.currencies.find((c) => c.code === siteConfig.defaultCurrency) ?? siteConfig.currencies[0];
  const provider = siteConfig.checkout.provider;
  const providerMeta = PAYMENT_PROVIDER_CATALOG.find((p) => p.value === provider);

  const [email, setEmail] = useState('');
  const [discount, setDiscount] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<ReturnType<typeof findDiscount>>(undefined);
  const [discountError, setDiscountError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  // Exactly the formula the server re-runs before charging anything, so the
  // number on the button is always the number the buyer pays.
  const { shipping, discountAmount, tax, total } = computeTotals(lines, appliedDiscount?.code);

  function applyDiscountCode() {
    const found = findDiscount(discount);
    setAppliedDiscount(found);
    setDiscountError(!found);
  }

  async function handlePay() {
    setLoading(true);
    setPayError(null);
    // Recorded before the redirect to the payment provider: pairing this with
    // `purchase` on the success page is what makes drop-off measurable.
    analytics.beginCheckout(
      total,
      lines.reduce((sum, l) => sum + l.quantity, 0),
      appliedDiscount?.code,
    );
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: lines.map((l) => ({ title: l.title, price: l.price, quantity: l.quantity })),
          discountCode: appliedDiscount?.code,
          customerEmail: email || undefined,
        }),
      });
      const data = await res.json();

      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.placed) {
        setPlaced({ reference: data.reference, instructions: data.instructions, delivered: data.delivered });
        return;
      }
      if (data.error === 'not_configured') {
        setPayError(
          data.reason === 'demo'
            ? 'This store is in demo mode — no payment was taken. Pick a payment provider in the Admin Studio to go live.'
            : `Payments aren’t finished being set up${
                data.missing?.length ? ` (missing ${data.missing.join(', ')})` : ''
              }. Please get in touch and we’ll take your order directly.`,
        );
        return;
      }
      setPayError(data.message ?? 'Something went wrong placing your order. Please try again.');
    } catch {
      setPayError('Something went wrong placing your order. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // Invoice / bank-transfer orders never leave the site, so the confirmation
  // has to live here rather than on the post-redirect success page.
  if (placed) {
    return (
      <div className="container-page max-w-xl py-24 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success">
          <Check size={26} />
        </span>
        <h1 className="mt-6 font-serif text-3xl">Order received</h1>
        <p className="mt-3 text-ink-soft">
          Thank you — your reference is <strong className="text-ink">{placed.reference}</strong>.
        </p>
        {placed.instructions && (
          <p className="mt-6 whitespace-pre-wrap rounded-card border border-line bg-surface p-5 text-left text-sm text-ink-soft">
            {placed.instructions}
          </p>
        )}
        <p className="mt-6 text-xs text-ink-muted">
          {placed.delivered
            ? 'We’ve got your order and will confirm by email shortly.'
            : `Please quote your reference when you pay, or contact us at ${siteConfig.email}.`}
        </p>
        <Link href="/collections/all" className="btn-outline mt-8">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (hydrated && lines.length === 0) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-serif text-3xl">Your cart is empty</h1>
        <p className="mt-3 text-ink-soft">Add something before heading to checkout.</p>
        <Link href="/collections/all" className="btn-primary mt-8">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto grid max-w-6xl lg:grid-cols-2">
        {/* Form side */}
        <div className="px-5 py-8 sm:px-10 lg:py-12">
          <div className="mx-auto max-w-lg">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-2xl">Checkout</h1>
              <Link href="/cart" className="inline-flex items-center gap-1 text-sm text-ink-muted hover:text-ink">
                <ChevronLeft size={15} /> Back to cart
              </Link>
            </div>

            {/* Express — the wallet buttons the provider will offer on its own
                hosted page. Switched off under Payments & checkout. */}
            {siteConfig.checkout.expressCheckout && (
              <div className="mt-8">
                <div className="grid grid-cols-3 gap-2">
                  {['Shop Pay', 'Apple Pay', 'G Pay'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={handlePay}
                      disabled={loading}
                      className="flex h-12 items-center justify-center rounded-xl border border-line bg-canvas text-sm font-semibold text-ink-soft transition-colors hover:border-ink disabled:opacity-60"
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="my-6 flex items-center gap-4 text-xs text-ink-muted">
                  <span className="h-px flex-1 bg-line" /> or pay another way <span className="h-px flex-1 bg-line" />
                </div>
              </div>
            )}

            {/* Contact */}
            <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
              <fieldset>
                <legend className="mb-3 font-serif text-lg">Contact</legend>
                <input
                  type="email"
                  placeholder="Email address"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
                  <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--color-accent))]" defaultChecked /> Email me with news and offers
                </label>
              </fieldset>

              <fieldset>
                <legend className="mb-3 font-serif text-lg">Delivery</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input placeholder="First name" className="input" />
                  <input placeholder="Last name" className="input" />
                  <input placeholder="Address" className="input sm:col-span-2" />
                  <input placeholder="Apartment, suite, etc. (optional)" className="input sm:col-span-2" />
                  <input placeholder="City" className="input" />
                  <input placeholder="Postal code" className="input" />
                  <input placeholder="Country" className="input sm:col-span-2" defaultValue="United States" />
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-3 font-serif text-lg">Payment</legend>
                <div className="rounded-xl border border-line bg-canvas p-4 text-sm text-ink-muted">
                  <p className="flex items-center gap-2">
                    <Lock size={14} className="shrink-0" />
                    {PAYMENT_NOTE[provider] ?? providerMeta?.description}
                  </p>
                </div>
              </fieldset>

              <button type="button" onClick={handlePay} disabled={loading} className="btn-accent w-full py-4 text-base disabled:opacity-70">
                <Lock size={16} />
                {loading
                  ? provider === 'invoice'
                    ? 'Placing your order…'
                    : 'Redirecting…'
                  : provider === 'invoice'
                    ? `Place order · ${formatMoney(total, currency)}`
                    : `Pay ${formatMoney(total, currency)}`}
              </button>
              {payError && (
                <p className="rounded-xl bg-surface-muted p-3 text-center text-xs text-ink-soft">{payError}</p>
              )}
              <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
                <ShieldCheck size={13} /> All transactions are secure and encrypted.
              </p>
            </form>
          </div>
        </div>

        {/* Summary side */}
        <aside className="border-t border-line bg-canvas px-5 py-8 sm:px-10 lg:border-l lg:border-t-0 lg:py-12">
          <div className="mx-auto max-w-md lg:sticky lg:top-12">
            <ul className="space-y-4">
              {lines.map((line) => (
                <li key={line.id} className="flex items-center gap-4">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg">
                    <MediaImage seed={line.image.seed} alt={line.image.alt} monogram={false} sizes="56px" />
                    <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-medium text-canvas">
                      {line.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{line.title}</p>
                    <p className="text-xs text-ink-muted">{[line.color, line.size].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="text-sm font-medium">{formatMoney(line.price * line.quantity, currency)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex gap-2">
              <div className="relative flex-1">
                <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                <input
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    setDiscountError(false);
                  }}
                  placeholder="Gift card or discount code"
                  className="input pl-9"
                />
              </div>
              <button onClick={applyDiscountCode} className="btn-outline px-5">
                Apply
              </button>
            </div>
            {appliedDiscount && <p className="mt-2 text-xs text-success">✓ {appliedDiscount.description}</p>}
            {discountError && <p className="mt-2 text-xs text-sale">“{discount}” isn’t a valid code.</p>}

            <dl className="mt-6 space-y-2.5 border-t border-line pt-6 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="font-medium">{formatMoney(subtotal, currency)}</dd>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-success">
                  <dt>{appliedDiscount?.description}</dt>
                  <dd className="font-medium">-{formatMoney(discountAmount, currency)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="flex items-center gap-1.5 text-ink-soft">
                  <Truck size={14} /> Shipping
                </dt>
                <dd className="font-medium">{shipping === 0 ? 'Free' : formatMoney(shipping, currency)}</dd>
              </div>
              {tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Estimated tax</dt>
                  <dd className="font-medium">{formatMoney(tax, currency)}</dd>
                </div>
              )}
            </dl>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
              <span className="font-medium">Total</span>
              <span className="font-serif text-2xl">{formatMoney(total, currency)}</span>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-xl bg-surface-muted p-3 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <Gift size={14} className="text-accent" /> Free gift wrapping available
              </span>
              <PaymentIcons methods={siteConfig.payments.slice(0, 4)} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
