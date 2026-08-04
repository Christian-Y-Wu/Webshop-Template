import { describe, expect, it } from 'vitest';
import {
  FEATURE_CATALOG,
  HOME_SECTION_CATALOG,
  PRESET_CATALOG,
  STORE_TYPE_CATALOG,
  validateSettings,
} from './settings-schema';

describe('validateSettings — design & homepage content', () => {
  it('accepts a settings object using every new field', () => {
    expect(
      validateSettings({
        theme: 'noir',
        fontPreset: 'modern',
        hero: { heading: 'Hello', primaryCtaHref: '/collections/all' },
        story: {
          title: 'Our beginning',
          text: 'One paragraph.\n\nAnother.',
          founderName: 'Jo',
          milestones: [{ year: '2020', title: 'Started', text: 'In a garage.' }],
        },
        newsletter: { heading: 'Join us', successText: 'Welcome!' },
        homeSections: { instagram: false, story: true },
      }),
    ).toEqual([]);
  });

  it('rejects unknown theme and font presets', () => {
    expect(validateSettings({ theme: 'neon' }).join(' ')).toContain('"theme"');
    expect(validateSettings({ fontPreset: 'comic-sans' }).join(' ')).toContain('"fontPreset"');
  });

  it('rejects unknown or non-boolean homepage sections', () => {
    expect(validateSettings({ homeSections: { heroo: true } }).join(' ')).toContain('heroo');
    expect(validateSettings({ homeSections: { faq: 'yes' } }).join(' ')).toContain('faq');
  });

  it('rejects unknown hero fields and non-string values', () => {
    expect(validateSettings({ hero: { headline: 'typo' } }).join(' ')).toContain('headline');
    expect(validateSettings({ hero: { heading: 42 } }).join(' ')).toContain('hero.heading');
  });

  it('rejects malformed story milestones', () => {
    expect(validateSettings({ story: { milestones: [{ year: 2020, title: 'x', text: 'y' }] } }).join(' ')).toContain(
      'milestone',
    );
  });
});

describe('validateSettings — analytics & consent', () => {
  it('accepts each provider in the catalog with a plausible id', () => {
    expect(validateSettings({ analytics: { provider: 'none' } })).toEqual([]);
    expect(validateSettings({ analytics: { provider: 'plausible', siteId: 'my-store.com' } })).toEqual([]);
    expect(validateSettings({ analytics: { provider: 'ga4', siteId: 'G-ABC123XYZ' } })).toEqual([]);
    expect(validateSettings({ analytics: { provider: 'umami', siteId: 'a-uuid-here' } })).toEqual([]);
  });

  it('rejects an unknown provider', () => {
    expect(validateSettings({ analytics: { provider: 'matomo' } }).join(' ')).toContain('provider');
  });

  it('catches a GA4 id that is not a measurement id — the commonest setup mistake', () => {
    expect(validateSettings({ analytics: { provider: 'ga4', siteId: 'UA-12345-1' } }).join(' ')).toContain(
      'G-XXXXXXXXXX',
    );
  });

  it('refuses a script URL that is not https or a same-origin path', () => {
    // A settings file is injected into every page — a javascript: URL here
    // would be stored XSS across the whole storefront.
    expect(
      validateSettings({ analytics: { provider: 'plausible', siteId: 'x.com', scriptUrl: 'javascript:alert(1)' } }).join(' '),
    ).toContain('scriptUrl');
    expect(
      validateSettings({ analytics: { provider: 'plausible', siteId: 'x.com', scriptUrl: 'http://insecure.example/s.js' } }).join(' '),
    ).toContain('scriptUrl');
  });

  it('allows a self-hosted https script and a proxied same-origin path', () => {
    expect(
      validateSettings({ analytics: { provider: 'umami', siteId: 'x', scriptUrl: 'https://stats.my-store.com/script.js' } }),
    ).toEqual([]);
    expect(
      validateSettings({ analytics: { provider: 'umami', siteId: 'x', scriptUrl: '/proxy/script.js' } }),
    ).toEqual([]);
  });

  it('rejects unknown fields in either group', () => {
    expect(validateSettings({ analytics: { trackingId: 'x' } }).join(' ')).toContain('Unknown analytics field');
    expect(validateSettings({ consent: { showBanner: true } }).join(' ')).toContain('Unknown consent field');
  });

  it('accepts full consent copy and requires enabled to be a boolean', () => {
    expect(
      validateSettings({
        consent: { enabled: true, title: 'Privacy', message: 'We use cookies.', policyHref: '/pages/privacy' },
      }),
    ).toEqual([]);
    expect(validateSettings({ consent: { enabled: 'yes' } }).join(' ')).toContain('true or false');
  });
});

describe('starter catalogs stay valid', () => {
  it.each(PRESET_CATALOG.map((p) => [p.key, p.settings] as const))(
    'preset "%s" produces a settings object the API would accept',
    (_key, settings) => {
      expect(validateSettings(settings)).toEqual([]);
    },
  );

  it.each(STORE_TYPE_CATALOG.map((t) => [t.key, t.settings] as const))(
    'store type "%s" produces a settings object the API would accept',
    (_key, settings) => {
      expect(validateSettings(settings)).toEqual([]);
    },
  );

  it('every store type sets a full homepage layout and feature set', () => {
    // Counted against the catalogues rather than hard-coded, so adding a
    // section or a feature flag can't leave a store type half-configured.
    for (const t of STORE_TYPE_CATALOG) {
      expect(Object.keys(t.settings.homeSections ?? {})).toHaveLength(HOME_SECTION_CATALOG.length);
      expect(Object.keys(t.settings.features ?? {})).toHaveLength(FEATURE_CATALOG.length);
    }
  });
});
