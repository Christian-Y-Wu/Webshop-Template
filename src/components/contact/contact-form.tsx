'use client';

import { useState } from 'react';
import { AlertCircle, Check, Loader2, Send } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { HoneypotField } from '@/components/ui/honeypot';
import { useContactForm } from '@/lib/use-form-post';

const SUBJECTS = [
  'Order enquiry',
  'Returns & exchanges',
  'Product question',
  'Wholesale & press',
  'Something else',
];

export function ContactForm() {
  const { status, error, demo, send, reset } = useContactForm();
  const [fields, setFields] = useState({
    name: '',
    email: '',
    subject: SUBJECTS[0],
    message: '',
  });
  const [honeypot, setHoneypot] = useState('');

  const set = (key: keyof typeof fields) => (value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  if (status === 'done') {
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/12 text-success">
          <Check size={26} />
        </div>
        <h2 className="mt-5 font-serif text-2xl">Message sent</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Thanks for reaching out — we typically reply within a few hours.
        </p>

        {/* Shown only while developing: in production the same situation is
            reported to the owner by the Admin Studio's Launch Checklist,
            where it belongs — a customer should never read about setup. */}
        {demo && process.env.NODE_ENV === 'development' && (
          <p className="mx-auto mt-5 max-w-sm rounded-xl bg-accent-soft px-4 py-3 text-left text-xs leading-relaxed text-accent">
            <strong>Demo mode:</strong> this message was logged to your terminal, not delivered. Set{' '}
            <code>RESEND_API_KEY</code> + <code>CONTACT_TO_EMAIL</code> (or{' '}
            <code>NOTIFY_WEBHOOK_URL</code>) in <code>.env.local</code> to receive it for real.
          </p>
        )}

        <button
          onClick={() => {
            setFields({ name: '', email: '', subject: SUBJECTS[0], message: '' });
            reset();
          }}
          className="btn-outline mt-6"
        >
          Send another message
        </button>
      </div>
    );
  }

  const sending = status === 'sending';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!sending) void send({ ...fields, honeypot });
      }}
      className="relative rounded-card border border-line bg-surface p-6 sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Name</span>
          <input
            required
            value={fields.name}
            onChange={(e) => set('name')(e.target.value)}
            className="input"
            placeholder="Your name"
            autoComplete="name"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Email</span>
          <input
            required
            type="email"
            value={fields.email}
            onChange={(e) => set('email')(e.target.value)}
            className="input"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Subject</span>
          <select
            value={fields.subject}
            onChange={(e) => set('subject')(e.target.value)}
            className="input"
          >
            {SUBJECTS.map((subject) => (
              <option key={subject}>{subject}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Message</span>
          <textarea
            required
            rows={5}
            value={fields.message}
            onChange={(e) => set('message')(e.target.value)}
            className="input resize-none"
            placeholder="How can we help?"
          />
        </label>
      </div>

      <HoneypotField value={honeypot} onChange={setHoneypot} />

      {status === 'error' && (
        <p
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl bg-sale/10 px-4 py-3 text-sm text-sale"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            {error}
            {siteConfig.email && (
              <>
                {' '}
                You can also email us at{' '}
                <a href={`mailto:${siteConfig.email}`} className="underline underline-offset-2">
                  {siteConfig.email}
                </a>
                .
              </>
            )}
          </span>
        </p>
      )}

      <button type="submit" disabled={sending} className="btn-primary mt-6 w-full sm:w-auto">
        {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
