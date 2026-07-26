'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Cookie, X } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { analyticsConfigured } from '@/lib/analytics';
import {
  CONSENT_CATEGORIES,
  CONSENT_VERSION,
  type ConsentState,
  acceptAll,
  clearConsent,
  onConsentChange,
  readConsent,
  rejectAll,
  writeConsent,
} from '@/lib/consent';

/* ==========================================================================
   COOKIE CONSENT BANNER

   Built to the rule that actually matters in the EU/UK: refusing must be as
   easy as accepting. "Reject" is a real button of equal weight sitting next
   to "Accept" — no dark pattern where declining is buried two panels deep.

   The banner does not appear at all when the store has nothing to ask about
   (no analytics provider configured), because asking permission to set
   cookies you don't set is just friction.

   Reopening: `<CookieSettingsLink />` renders the "Cookie settings" control
   the footer needs — withdrawing consent has to stay as easy as giving it.
   ========================================================================== */

/** Nothing to consent to → no banner. Keeps a cookie-free store frictionless. */
function bannerNeeded(): boolean {
  return siteConfig.consent.enabled && analyticsConfigured();
}

export function CookieConsent() {
  const [decided, setDecided] = useState<ConsentState | null | undefined>(undefined);
  const [customising, setCustomising] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(false);
  const [marketingOn, setMarketingOn] = useState(false);

  // `undefined` = not read yet. Nothing renders during that first pass, so
  // the server HTML and the first client render always agree.
  useEffect(() => {
    if (!bannerNeeded()) return;
    setDecided(readConsent());
    return onConsentChange((state) => {
      setDecided(state);
      if (!state) setCustomising(false);
    });
  }, []);

  const decide = useCallback((state: ConsentState) => {
    writeConsent(state);
    setDecided(state);
    setCustomising(false);
  }, []);

  const saveChoice = () =>
    decide({
      analytics: analyticsOn,
      marketing: marketingOn,
      decidedAt: new Date().toISOString(),
      version: CONSENT_VERSION,
    });

  const open = bannerNeeded() && decided === null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-consent-title"
          className="fixed inset-x-0 bottom-0 z-[var(--z-modal)] p-3 sm:p-4"
        >
          <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-canvas p-5 shadow-pop sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <Cookie size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="cookie-consent-title" className="font-serif text-lg">
                  {siteConfig.consent.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {siteConfig.consent.message}{' '}
                  {siteConfig.consent.policyHref && (
                    <Link
                      href={siteConfig.consent.policyHref}
                      className="underline underline-offset-2 hover:text-ink"
                    >
                      Read our privacy policy
                    </Link>
                  )}
                </p>
              </div>
              {/* Dismissing without choosing is NOT consent — closing the
                  banner records a rejection rather than leaving it ambiguous. */}
              <button
                onClick={() => decide(rejectAll())}
                aria-label="Close without accepting"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            {customising && (
              <ul className="mt-5 space-y-3 border-t border-line pt-4">
                {CONSENT_CATEGORIES.map((category) => {
                  const checked =
                    category.key === 'necessary'
                      ? true
                      : category.key === 'analytics'
                        ? analyticsOn
                        : marketingOn;
                  return (
                    <li key={category.key} className="flex items-start gap-3">
                      <input
                        id={`consent-${category.key}`}
                        type="checkbox"
                        checked={checked}
                        disabled={category.alwaysOn}
                        onChange={(e) =>
                          category.key === 'analytics'
                            ? setAnalyticsOn(e.target.checked)
                            : setMarketingOn(e.target.checked)
                        }
                        className="mt-1 h-4 w-4 shrink-0 accent-accent disabled:opacity-50"
                      />
                      <label htmlFor={`consent-${category.key}`} className="block cursor-pointer">
                        <span className="text-sm font-medium">
                          {category.label}
                          {category.alwaysOn && (
                            <span className="ml-2 text-xs font-normal text-ink-muted">
                              Always active
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">
                          {category.description}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              {customising ? (
                <button onClick={saveChoice} className="btn-outline order-2 sm:order-1">
                  Save my choices
                </button>
              ) : (
                <button
                  onClick={() => setCustomising(true)}
                  className="order-3 text-sm text-ink-muted underline underline-offset-2 hover:text-ink sm:order-1 sm:mr-auto sm:self-center"
                >
                  Customise
                </button>
              )}
              {/* Equal visual weight, deliberately: an easier "accept" than
                  "reject" is exactly what regulators treat as invalid consent. */}
              <button onClick={() => decide(rejectAll())} className="btn-outline order-2">
                Reject optional
              </button>
              <button onClick={() => decide(acceptAll())} className="btn-primary order-1 sm:order-3">
                Accept all
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * "Cookie settings" control for the footer. Renders nothing when the store
 * asks for no consent, so it never becomes a link to an empty promise.
 */
export function CookieSettingsLink({ className }: { className?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || !bannerNeeded()) return null;

  return (
    <button
      type="button"
      // Clearing the decision reopens the banner via the change event.
      onClick={clearConsent}
      className={className}
    >
      Cookie settings
    </button>
  );
}
