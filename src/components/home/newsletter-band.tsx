'use client';

import { useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { HoneypotField } from '@/components/ui/honeypot';
import { MediaImage } from '@/components/ui/media-image';
import { Reveal } from '@/components/ui/reveal';
import { useNewsletterSignup } from '@/lib/use-form-post';

export function NewsletterBand() {
  // Copy is configurable (Admin Studio → Homepage → Newsletter band);
  // the section itself toggles via homeSections.newsletter.
  const copy = siteConfig.newsletter;
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  // Posts to /api/newsletter — the address is delivered to the store's inbox
  // or webhook rather than dropped on the floor.
  const { status, error, subscribe } = useNewsletterSignup('homepage-band');
  const done = status === 'done';
  const sending = status === 'sending';

  return (
    <section className="container-page mt-20 lg:mt-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-[26px] px-6 py-16 text-center text-white sm:px-12 lg:py-24">
          <MediaImage seed="newsletter-band" alt="" monogram={false} sizes="100vw" />
          <div className="absolute inset-0 bg-ink/70" />
          <div className="relative mx-auto max-w-xl">
            <p className="text-xs font-medium uppercase tracking-eyebrow text-white/70">{copy.eyebrow}</p>
            <h2 className="mt-4 font-serif text-[clamp(1.9rem,3.5vw,3rem)] leading-tight text-white text-balance">
              {copy.heading}
            </h2>
            <p className="mt-3 text-white/75">{copy.text}</p>

            {done ? (
              <p className="mx-auto mt-8 inline-flex items-center gap-2 rounded-pill bg-white/15 px-5 py-3 text-sm backdrop-blur">
                <Check size={16} /> {copy.successText}
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!sending) void subscribe(email, honeypot);
                }}
                className="relative mx-auto mt-8 flex max-w-md items-center rounded-pill bg-white/95 p-1.5"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 bg-transparent px-5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                  aria-label="Email address"
                />
                <HoneypotField value={honeypot} onChange={setHoneypot} />
                <button
                  type="submit"
                  disabled={sending}
                  className="btn bg-ink px-6 py-3 text-canvas hover:bg-accent hover:text-accent-ink"
                >
                  {copy.buttonLabel}
                  {sending ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                </button>
              </form>
            )}

            {status === 'error' && (
              <p role="alert" className="mx-auto mt-3 max-w-md text-sm text-white">
                {error}
              </p>
            )}
            <p className="mt-4 text-xs text-white/50">No spam, unsubscribe anytime. We respect your privacy.</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
