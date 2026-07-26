'use client';

import { useCallback, useState } from 'react';
import { analytics } from '@/lib/analytics';
import { HONEYPOT_FIELD } from '@/lib/form-submission';

/* ==========================================================================
   FORM SUBMISSION HOOKS

   The storefront has one contact form and three newsletter sign-ups (the
   homepage band, the footer and the welcome popup). They all used to fake
   success independently. These hooks give them one implementation, so a fix
   to error handling or spam protection applies to all four at once.
   ========================================================================== */

export type SubmitStatus = 'idle' | 'sending' | 'done' | 'error';

const MESSAGES: Record<string, string> = {
  invalid_email: 'That email address doesn’t look right — mind checking it?',
  missing_fields: 'Please fill in your name and message.',
  rate_limited: 'That’s a few too many attempts. Please try again in a little while.',
  delivery_failed: 'We couldn’t send that just now. Please try again, or email us directly.',
  bad_origin: 'Your browser blocked that request. Please reload the page and try again.',
  network: 'We couldn’t reach the store. Please check your connection and try again.',
};

function messageFor(code: string | undefined): string {
  return (code && MESSAGES[code]) || MESSAGES.delivery_failed;
}

interface PostResult {
  ok: boolean;
  demo?: boolean;
  error?: string;
  discountCode?: string | null;
}

async function post(url: string, payload: Record<string, unknown>): Promise<PostResult> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as PostResult;
    if (!res.ok) return { ok: false, error: data.error ?? 'delivery_failed' };
    return data;
  } catch {
    return { ok: false, error: 'network' };
  }
}

interface FormPostState {
  status: SubmitStatus;
  /** Ready-to-display error copy; empty unless status is 'error'. */
  error: string;
  /**
   * True when the submission was accepted but no inbox or webhook is
   * configured. The storefront still shows a normal confirmation — the
   * Admin Studio's Launch Checklist is where this gets surfaced to the owner.
   */
  demo: boolean;
  reset: () => void;
}

export interface NewsletterForm extends FormPostState {
  /** The welcome code the store actually has configured, if any. */
  discountCode: string | null;
  subscribe: (email: string, honeypot?: string) => Promise<boolean>;
}

/** Newsletter sign-up. `source` records which placement converted. */
export function useNewsletterSignup(source: string): NewsletterForm {
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);
  const [discountCode, setDiscountCode] = useState<string | null>(null);

  const subscribe = useCallback(
    async (email: string, honeypot = '') => {
      if (!email.trim()) return false;
      setStatus('sending');
      setError('');

      const result = await post('/api/newsletter', {
        email: email.trim(),
        source,
        [HONEYPOT_FIELD]: honeypot,
      });

      if (!result.ok) {
        setError(messageFor(result.error));
        setStatus('error');
        return false;
      }

      setDemo(!!result.demo);
      setDiscountCode(result.discountCode ?? null);
      setStatus('done');
      analytics.newsletterSignup(source);
      return true;
    },
    [source],
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setError('');
  }, []);

  return { status, error, demo, discountCode, subscribe, reset };
}

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  honeypot?: string;
}

export interface ContactForm extends FormPostState {
  send: (message: ContactMessage) => Promise<boolean>;
}

/** Contact-page message. */
export function useContactForm(): ContactForm {
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);

  const send = useCallback(async (input: ContactMessage) => {
    setStatus('sending');
    setError('');

    const result = await post('/api/contact', {
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      [HONEYPOT_FIELD]: input.honeypot ?? '',
    });

    if (!result.ok) {
      setError(messageFor(result.error));
      setStatus('error');
      return false;
    }

    setDemo(!!result.demo);
    setStatus('done');
    return true;
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setError('');
  }, []);

  return { status, error, demo, send, reset };
}
