import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

/* The banner and the analytics gate both read siteConfig at module scope, so
   the store's configuration is mocked for the whole suite. What's covered
   here is the promise that matters legally: nothing is tracked until the
   visitor says yes, and saying no is exactly as easy as saying yes. */
vi.mock('@/config/site', () => ({
  siteConfig: {
    name: 'Test Store',
    defaultCurrency: 'USD',
    analytics: { provider: 'plausible', siteId: 'test.example', scriptUrl: '' },
    consent: {
      enabled: true,
      title: 'We value your privacy',
      message: 'We use cookies.',
      policyHref: '/pages/privacy',
    },
  },
}));

const { CookieConsent } = await import('@/components/marketing/cookie-consent');
const { analyticsAllowed } = await import('@/lib/analytics');
const { readConsent } = await import('@/lib/consent');

/** The banner reads localStorage in an effect, so it appears after mount. */
async function renderBanner() {
  render(<CookieConsent />);
  return screen.findByText('We value your privacy');
}

const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  window.localStorage.clear();
});

describe('CookieConsent', () => {
  it('asks before any tracking is permitted', async () => {
    await renderBanner();
    expect(analyticsAllowed()).toBe(false);
  });

  it('offers rejection with the same prominence as acceptance', async () => {
    await renderBanner();

    // Both are real buttons in the same row — burying "reject" behind an
    // extra panel is what makes a consent banner legally invalid.
    expect(screen.getByRole('button', { name: /accept all/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject optional/i })).toBeInTheDocument();
  });

  it('permits analytics only after the visitor accepts', async () => {
    await renderBanner();
    expect(analyticsAllowed()).toBe(false);

    click(/accept all/i);

    expect(analyticsAllowed()).toBe(true);
    expect(readConsent()).toMatchObject({ analytics: true, marketing: true });
  });

  it('keeps analytics off after a rejection, and records the decision', async () => {
    await renderBanner();

    click(/reject optional/i);

    expect(analyticsAllowed()).toBe(false);
    // Recorded, not merely dismissed — otherwise the banner would nag on
    // every page view and the refusal would never be provable.
    expect(readConsent()).toMatchObject({ analytics: false, marketing: false });
  });

  it('treats closing the banner as a rejection rather than leaving it ambiguous', async () => {
    await renderBanner();

    click(/close without accepting/i);

    expect(readConsent()).toMatchObject({ analytics: false });
    expect(analyticsAllowed()).toBe(false);
  });

  it('allows analytics without marketing via the granular panel', async () => {
    await renderBanner();

    click(/customise/i);
    fireEvent.click(screen.getByLabelText(/^Analytics/));
    click(/save my choices/i);

    expect(readConsent()).toMatchObject({ analytics: true, marketing: false });
    expect(analyticsAllowed()).toBe(true);
  });

  it('never lets the strictly-necessary category be switched off', async () => {
    await renderBanner();

    click(/customise/i);

    const necessary = screen.getByLabelText(/^Strictly necessary/);
    expect(necessary).toBeDisabled();
    expect(necessary).toBeChecked();
  });

  it('does not re-ask a visitor who has already decided', () => {
    window.localStorage.setItem(
      'aura:consent',
      JSON.stringify({ analytics: true, marketing: true, decidedAt: '', version: 1 }),
    );

    render(<CookieConsent />);

    expect(screen.queryByText('We value your privacy')).not.toBeInTheDocument();
  });
});
