import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_KEY,
  CONSENT_VERSION,
  acceptAll,
  clearConsent,
  hasConsent,
  onConsentChange,
  readConsent,
  rejectAll,
  writeConsent,
} from '@/lib/consent';

beforeEach(() => {
  window.localStorage.clear();
});

describe('readConsent', () => {
  it('returns null before the visitor has decided — the "ask again" signal', () => {
    expect(readConsent()).toBeNull();
  });

  it('round-trips a stored decision', () => {
    writeConsent(acceptAll());
    expect(readConsent()).toMatchObject({ analytics: true, marketing: true });
  });

  it('ignores a record from an older consent version, so the banner re-asks', () => {
    window.localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ analytics: true, marketing: true, decidedAt: '', version: CONSENT_VERSION - 1 }),
    );
    expect(readConsent()).toBeNull();
  });

  it('ignores malformed or non-boolean records rather than guessing', () => {
    window.localStorage.setItem(CONSENT_KEY, 'not json');
    expect(readConsent()).toBeNull();

    window.localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ analytics: 'yes', marketing: true, version: CONSENT_VERSION }),
    );
    expect(readConsent()).toBeNull();
  });
});

describe('hasConsent', () => {
  it('is false for optional categories until the visitor opts in', () => {
    expect(hasConsent('analytics')).toBe(false);
    expect(hasConsent('marketing')).toBe(false);
  });

  it('is always true for strictly necessary storage', () => {
    expect(hasConsent('necessary')).toBe(true);
  });

  it('reflects a granular decision', () => {
    writeConsent({
      analytics: true,
      marketing: false,
      decidedAt: new Date().toISOString(),
      version: CONSENT_VERSION,
    });
    expect(hasConsent('analytics')).toBe(true);
    expect(hasConsent('marketing')).toBe(false);
  });

  it('returns true regardless of storage when the store asks for no consent', () => {
    expect(hasConsent('analytics', false)).toBe(true);
  });

  it('stays false after an explicit rejection', () => {
    writeConsent(rejectAll());
    expect(hasConsent('analytics')).toBe(false);
  });
});

describe('onConsentChange', () => {
  it('notifies subscribers when a decision is recorded', () => {
    const handler = vi.fn();
    const unsubscribe = onConsentChange(handler);

    writeConsent(acceptAll());

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toMatchObject({ analytics: true });
    unsubscribe();
  });

  it('notifies with null when consent is withdrawn, and stops after unsubscribe', () => {
    const handler = vi.fn();
    const unsubscribe = onConsentChange(handler);

    clearConsent();
    expect(handler).toHaveBeenLastCalledWith(null);
    expect(readConsent()).toBeNull();

    unsubscribe();
    writeConsent(acceptAll());
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
