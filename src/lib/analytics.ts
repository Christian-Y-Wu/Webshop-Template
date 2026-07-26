import type { AnalyticsProvider } from '@/config/settings-schema';
import { siteConfig } from '@/config/site';
import { hasConsent } from '@/lib/consent';

/* ==========================================================================
   ANALYTICS — one small API over several providers.

   You cannot run a shop you can't measure: which products get viewed, where
   carts die, whether the discount code actually converts. The template stayed
   silent on all of it, so this adds a provider-agnostic `track()` plus the
   standard ecommerce funnel events, wired into the components that already
   know when those things happen.

   Three rules shape the design:

   1. CONSENT FIRST. Nothing loads and nothing is sent until the visitor has
      allowed the analytics category (see src/lib/consent.ts). Turning the
      banner off in the Admin Studio is the only way around that, and that's
      the store owner's call to make, not this module's.

   2. NO VENDOR LOCK-IN. Providers are a switch in the settings, not an
      import. Swapping Plausible for GA4 is one dropdown, no code.

   3. NEVER THROW. A blocked script, an ad-blocker, a typo'd site ID — none
      of it may break a page. Every call is wrapped and silent.
   ========================================================================== */

/* The provider union lives in settings-schema.ts with the rest of the store
   configuration, so the Admin Studio and the storefront share one definition. */
export type { AnalyticsProvider };

/** The events the storefront emits. A closed set, so providers stay mappable. */
export type AnalyticsEvent =
  | 'page_view'
  | 'view_item'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'purchase'
  | 'search'
  | 'newsletter_signup';

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

/* ---- Provider globals ----------------------------------------------------- */

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: AnalyticsProps }) => void;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    umami?: { track: (event: string, data?: AnalyticsProps) => void };
  }
}

/* ---- State ---------------------------------------------------------------- */

export function analyticsProvider(): AnalyticsProvider {
  return siteConfig.analytics.provider;
}

/** Configured = a provider is chosen and it has the ID it needs to work. */
export function analyticsConfigured(): boolean {
  const { provider, siteId } = siteConfig.analytics;
  return provider !== 'none' && siteId.trim().length > 0;
}

/**
 * May tracking run right now? False until the visitor consents, unless the
 * store has the consent banner switched off.
 */
export function analyticsAllowed(): boolean {
  if (!analyticsConfigured()) return false;
  return hasConsent('analytics', siteConfig.consent.enabled);
}

/* ---- Sending -------------------------------------------------------------- */

/** Drop undefined values — no provider wants `{ price: undefined }`. */
function compact(props?: AnalyticsProps): AnalyticsProps {
  if (!props) return {};
  return Object.fromEntries(
    Object.entries(props).filter(([, v]) => v !== undefined && v !== ''),
  ) as AnalyticsProps;
}

function send(event: AnalyticsEvent, props: AnalyticsProps): void {
  switch (siteConfig.analytics.provider) {
    case 'plausible':
      // Plausible auto-tracks page views via its script; sending our own
      // would double-count every visit.
      if (event === 'page_view') return;
      window.plausible?.(event, Object.keys(props).length ? { props } : undefined);
      return;

    case 'ga4':
      // GA4 already understands these names, so reports populate with no
      // custom setup — that's why the event list uses GA4's vocabulary.
      window.gtag?.('event', event, props);
      return;

    case 'umami':
      if (event === 'page_view') return; // also automatic
      window.umami?.track(event, props);
      return;

    default:
      return;
  }
}

/**
 * Record an event. Safe to call from anywhere, at any time: it no-ops when
 * analytics is off, unconfigured, unconsented, or running on the server.
 */
export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  if (typeof window === 'undefined') return;
  if (!analyticsAllowed()) return;
  try {
    send(event, compact(props));
  } catch {
    // Analytics must never take a page down with it.
  }
}

/* ---- Ecommerce helpers ----------------------------------------------------
   Thin named wrappers so components describe what happened in the shop's own
   language and never have to remember an event name or property spelling. */

interface TrackedProduct {
  id?: string;
  slug?: string;
  title: string;
  price: number;
  category?: string;
}

function itemProps(product: TrackedProduct, extra?: AnalyticsProps): AnalyticsProps {
  return {
    item_id: product.id ?? product.slug,
    item_name: product.title,
    item_category: product.category,
    price: product.price,
    currency: siteConfig.defaultCurrency,
    ...extra,
  };
}

export const analytics = {
  pageView: (path: string) => track('page_view', { path }),

  viewItem: (product: TrackedProduct) => track('view_item', itemProps(product)),

  addToCart: (product: TrackedProduct, quantity = 1) =>
    track('add_to_cart', itemProps(product, { quantity, value: product.price * quantity })),

  removeFromCart: (product: TrackedProduct, quantity = 1) =>
    track('remove_from_cart', itemProps(product, { quantity })),

  viewCart: (value: number, items: number) =>
    track('view_cart', { value, items, currency: siteConfig.defaultCurrency }),

  beginCheckout: (value: number, items: number, discountCode?: string) =>
    track('begin_checkout', {
      value,
      items,
      currency: siteConfig.defaultCurrency,
      coupon: discountCode,
    }),

  /** Fired on the success page, keyed by the Stripe session id. */
  purchase: (transactionId: string, value?: number) =>
    track('purchase', {
      transaction_id: transactionId,
      value,
      currency: siteConfig.defaultCurrency,
    }),

  search: (term: string, results: number) =>
    track('search', { search_term: term.slice(0, 100), results }),

  newsletterSignup: (source: string) => track('newsletter_signup', { source }),
};

/* ---- Script URLs ---------------------------------------------------------- */

/**
 * Where each provider's script lives. `scriptUrl` overrides it, which is how
 * you point Plausible or Umami at a self-hosted instance, or proxy the script
 * through your own domain so ad-blockers don't eat it.
 */
export function analyticsScriptSrc(): string | null {
  const { provider, siteId, scriptUrl } = siteConfig.analytics;
  if (!analyticsConfigured()) return null;
  if (scriptUrl.trim()) return scriptUrl.trim();

  switch (provider) {
    case 'plausible':
      return 'https://plausible.io/js/script.js';
    case 'umami':
      return 'https://cloud.umami.is/script.js';
    case 'ga4':
      return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(siteId)}`;
    default:
      return null;
  }
}
