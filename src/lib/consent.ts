/* ==========================================================================
   COOKIE / TRACKING CONSENT

   A store that sells into the EU or UK may not load analytics or marketing
   scripts before the visitor agrees (GDPR + the ePrivacy directive), and the
   "reject" path has to be exactly as easy as the "accept" one. This module is
   the single source of truth for that decision; the banner writes it and the
   analytics loader reads it.

   Design notes:
   - Stored in localStorage, not a cookie: the consent record itself is
     strictly necessary, and keeping it out of the request headers means it
     can never be read by a third party.
   - Versioned. Bump CONSENT_VERSION when the categories change and every
     visitor is asked again, which is what "consent must be specific" means.
   - Changes broadcast a DOM event, so scripts can start the moment a visitor
     accepts without a page reload.
   ========================================================================== */

export const CONSENT_KEY = 'aura:consent';
export const CONSENT_EVENT = 'aura:consent-change';

/** Raise this whenever the meaning of a category changes. */
export const CONSENT_VERSION = 1;

/**
 * `necessary` is not listed: it covers the cart, login session and the
 * consent record itself, is never optional, and never needs asking about.
 */
export interface ConsentState {
  /** Audience measurement — page views, funnels, product performance. */
  analytics: boolean;
  /** Ad platforms, remarketing pixels, cross-site profiling. */
  marketing: boolean;
  /** ISO timestamp of the decision — proof of when consent was given. */
  decidedAt: string;
  version: number;
}

export const CONSENT_CATEGORIES = [
  {
    key: 'necessary' as const,
    label: 'Strictly necessary',
    description:
      'Keeps your cart, language, currency and sign-in working. The store cannot function without these, so they are always on.',
    alwaysOn: true,
  },
  {
    key: 'analytics' as const,
    label: 'Analytics',
    description:
      'Anonymous statistics about which pages and products people visit, so we know what to improve.',
    alwaysOn: false,
  },
  {
    key: 'marketing' as const,
    label: 'Marketing',
    description:
      'Lets us measure our ads and show you relevant offers on other sites.',
    alwaysOn: false,
  },
];

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number]['key'];

function decision(analytics: boolean, marketing: boolean): ConsentState {
  return {
    analytics,
    marketing,
    decidedAt: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
}

export const acceptAll = () => decision(true, true);
export const rejectAll = () => decision(false, false);

/**
 * Read the stored decision. Returns null when the visitor hasn't chosen yet,
 * or when the stored record predates the current CONSENT_VERSION — both mean
 * "ask again", which is the safe default.
 */
export function readConsent(): ConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed?.version !== CONSENT_VERSION) return null;
    if (typeof parsed.analytics !== 'boolean' || typeof parsed.marketing !== 'boolean') return null;
    return {
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : '',
      version: CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

/** Persist a decision and tell the rest of the page about it. */
export function writeConsent(state: ConsentState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
  } catch {
    // Private-browsing quota errors must not break the banner; the decision
    // still applies for this page view via the event below.
  }
  window.dispatchEvent(new CustomEvent<ConsentState>(CONSENT_EVENT, { detail: state }));
}

/** Clear the decision so the banner asks again (the "change settings" path). */
export function clearConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}

/**
 * Has the visitor allowed `category`?
 *
 * `requireConsent` mirrors the store's configured consent mode. When a store
 * only sells somewhere that doesn't require prior consent, the owner can turn
 * the banner off and this returns true — the decision is the owner's, and
 * it's made once in the Admin Studio rather than scattered through the code.
 */
export function hasConsent(category: ConsentCategory, requireConsent = true): boolean {
  if (category === 'necessary') return true;
  if (!requireConsent) return true;
  return readConsent()?.[category] === true;
}

/** Subscribe to consent changes. Returns an unsubscribe function. */
export function onConsentChange(handler: (state: ConsentState | null) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => handler((event as CustomEvent<ConsentState | null>).detail);
  window.addEventListener(CONSENT_EVENT, listener);
  // Another tab deciding counts too — consent is per visitor, not per tab.
  const storage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY) handler(readConsent());
  };
  window.addEventListener('storage', storage);
  return () => {
    window.removeEventListener(CONSENT_EVENT, listener);
    window.removeEventListener('storage', storage);
  };
}
