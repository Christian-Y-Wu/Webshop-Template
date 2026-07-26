'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import { siteConfig } from '@/config/site';
import { analyticsConfigured, analyticsScriptSrc } from '@/lib/analytics';
import { hasConsent, onConsentChange } from '@/lib/consent';

/* ==========================================================================
   ANALYTICS LOADER

   Mounts the configured provider's script — and only once the visitor has
   allowed it. Nothing is requested from a third party before that, which is
   the part of "cookie compliance" that banners usually get wrong: they ask
   for permission while the tracker is already running.

   The script tag appears the moment consent is given, with no page reload,
   because the banner broadcasts its decision (see src/lib/consent.ts).
   ========================================================================== */

function useAnalyticsAllowed(): boolean {
  const requireConsent = siteConfig.consent.enabled;
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!analyticsConfigured()) return;
    // Read after mount only: consent lives in localStorage, and deciding on
    // the server would render one thing and hydrate another.
    setAllowed(hasConsent('analytics', requireConsent));
    return onConsentChange(() => setAllowed(hasConsent('analytics', requireConsent)));
  }, [requireConsent]);

  return allowed;
}

/** GA4 needs an explicit page_view on client-side navigation; the others don't. */
function Ga4RouteTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const query = searchParams?.toString();
    window.gtag?.('event', 'page_view', {
      page_path: query ? `${pathname}?${query}` : pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname, searchParams]);

  return null;
}

/**
 * `useSearchParams` opts a route out of static rendering unless it sits
 * behind a Suspense boundary — without this wrapper, adding analytics would
 * quietly turn every statically generated page dynamic.
 */
function Ga4RouteTracker() {
  return (
    <Suspense fallback={null}>
      <Ga4RouteTrackerInner />
    </Suspense>
  );
}

export function AnalyticsScripts() {
  const allowed = useAnalyticsAllowed();
  const { provider, siteId } = siteConfig.analytics;
  const src = analyticsScriptSrc();

  if (!allowed || !src) return null;

  if (provider === 'plausible') {
    return <Script src={src} data-domain={siteId} strategy="afterInteractive" defer />;
  }

  if (provider === 'umami') {
    return <Script src={src} data-website-id={siteId} strategy="afterInteractive" defer />;
  }

  if (provider === 'ga4') {
    return (
      <>
        <Script src={src} strategy="afterInteractive" />
        <Script id="ga4-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
gtag('js', new Date());
// The template sends page views itself on route change, so the automatic
// one would double-count every client-side navigation.
gtag('config', ${JSON.stringify(siteId)}, { send_page_view: false, anonymize_ip: true });
gtag('event', 'page_view');`}
        </Script>
        <Ga4RouteTracker />
      </>
    );
  }

  return null;
}
