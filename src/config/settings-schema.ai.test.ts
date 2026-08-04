import { describe, expect, it } from 'vitest';
import {
  FEATURE_CATALOG,
  PAYMENT_PROVIDER_CATALOG,
  STORE_TYPE_CATALOG,
  validateSettings,
} from './settings-schema';

/* Validation for the settings groups added alongside the assistant, the
   swappable payment providers and the imagery controls. These all arrive from
   the Admin Studio over HTTP, so "the studio wouldn't send that" is not a
   guarantee — every field is checked before it reaches disk. */

describe('validateSettings — AI assistant', () => {
  it('accepts a complete ai block', () => {
    expect(
      validateSettings({
        ai: {
          enabled: true,
          model: 'claude-opus-5',
          assistantName: 'Concierge',
          greeting: 'Hi there',
          suggestions: ['Shipping?', 'Returns?'],
          knowledge: 'Runs small.',
          handoffEmail: 'help@example.com',
          copyAssist: false,
        },
      }),
    ).toEqual([]);
  });

  it('rejects an unknown model', () => {
    expect(validateSettings({ ai: { model: 'gpt-4' } }).join(' ')).toContain('ai.model');
  });

  it('rejects unknown ai fields', () => {
    expect(validateSettings({ ai: { temperature: 0.7 } }).join(' ')).toContain('temperature');
  });

  it('caps the suggestion chips and the knowledge note', () => {
    expect(
      validateSettings({ ai: { suggestions: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } }).join(' '),
    ).toContain('six chips');
    expect(validateSettings({ ai: { knowledge: 'x'.repeat(9000) } }).join(' ')).toContain('too long');
  });

  it('rejects non-string suggestions', () => {
    expect(validateSettings({ ai: { suggestions: [1, 2] } }).join(' ')).toContain('suggestions');
  });
});

describe('validateSettings — checkout & payments', () => {
  it('accepts every provider in the catalogue', () => {
    for (const provider of PAYMENT_PROVIDER_CATALOG) {
      const settings =
        provider.value === 'paymentLink'
          ? { checkout: { provider: provider.value, paymentLinkUrl: 'https://buy.example.com/x' } }
          : { checkout: { provider: provider.value } };
      expect(validateSettings(settings)).toEqual([]);
    }
  });

  it('rejects an unknown provider', () => {
    expect(validateSettings({ checkout: { provider: 'bitcoin' } }).join(' ')).toContain('checkout.provider');
  });

  it('requires a link for the payment-link provider', () => {
    expect(validateSettings({ checkout: { provider: 'paymentLink' } }).join(' ')).toContain('checkout URL');
  });

  it('only allows https payment links', () => {
    // The buyer is redirected here on click, so javascript: and http: are out.
    expect(
      validateSettings({ checkout: { provider: 'paymentLink', paymentLinkUrl: 'javascript:alert(1)' } }).join(' '),
    ).toContain('https://');
    expect(
      validateSettings({ checkout: { provider: 'paymentLink', paymentLinkUrl: 'http://buy.example.com' } }).join(' '),
    ).toContain('https://');
  });

  it('rejects impossible money values', () => {
    expect(validateSettings({ checkout: { taxRatePercent: -1 } }).join(' ')).toContain('taxRatePercent');
    expect(validateSettings({ checkout: { taxRatePercent: 120 } }).join(' ')).toContain('taxRatePercent');
    expect(validateSettings({ checkout: { shippingFlatRate: -5 } }).join(' ')).toContain('shippingFlatRate');
  });
});

describe('validateSettings — imagery', () => {
  it('accepts a complete imagery block', () => {
    expect(
      validateSettings({
        imagery: {
          placeholderStyle: 'duotone',
          monogram: false,
          grain: true,
          productAspect: 'square',
          hoverEffect: 'zoom',
          corners: 'sharp',
        },
      }),
    ).toEqual([]);
  });

  it('rejects unknown styles and fields', () => {
    expect(validateSettings({ imagery: { placeholderStyle: 'neon' } }).join(' ')).toContain('placeholderStyle');
    expect(validateSettings({ imagery: { productAspect: '16:9' } }).join(' ')).toContain('productAspect');
    expect(validateSettings({ imagery: { blur: true } }).join(' ')).toContain('blur');
  });
});

describe('feature flags stay in sync', () => {
  it('every store type sets a value for every catalogued feature', () => {
    // A missing key would silently switch that feature off when someone picks
    // a store type, which is exactly the kind of bug nobody notices.
    for (const type of STORE_TYPE_CATALOG) {
      const keys = Object.keys(type.settings.features ?? {});
      expect(keys.sort()).toEqual(FEATURE_CATALOG.map((f) => f.key).sort());
    }
  });

  it('validates new feature flags as booleans', () => {
    expect(validateSettings({ features: { sizeGuide: true, backToTop: false } })).toEqual([]);
    expect(validateSettings({ features: { sizeGuide: 'yes' } }).join(' ')).toContain('sizeGuide');
  });
});
