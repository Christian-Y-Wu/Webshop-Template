import { NextRequest, NextResponse } from 'next/server';
import {
  LIMITS,
  cleanMultiline,
  cleanText,
  isBot,
  isValidEmail,
  sameOrigin,
} from '@/lib/form-submission';
import { notify } from '@/lib/notify';
import { CONTACT_LIMIT, rateLimit } from '@/lib/rate-limit';

/* ==========================================================================
   POST /api/contact — delivers a contact-page message to the store owner.

   Response shape (always 200 unless the request itself is wrong):
     { ok: true, demo: false }  → delivered to email and/or webhook
     { ok: true, demo: true }   → nothing configured; logged server-side only
     { ok: false, error }       → validation, rate limit or delivery failure

   `demo` is what lets the form tell the truth: the storefront shows the
   normal confirmation, and the Admin Studio's Launch Checklist flags an
   unconfigured inbox before the store goes live.
   ========================================================================== */

export async function POST(req: NextRequest) {
  if (!sameOrigin(req.headers.get('origin'), req.nextUrl.host)) {
    return NextResponse.json({ ok: false, error: 'bad_origin' }, { status: 403 });
  }

  const { ok: allowed, retryAfterS } = rateLimit(CONTACT_LIMIT, req);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited', retryAfterS },
      { status: 429, headers: { 'Retry-After': String(retryAfterS) } },
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  // Caught bots get the same answer a person gets — see HONEYPOT_FIELD.
  if (isBot(body)) {
    return NextResponse.json({ ok: true, demo: false });
  }

  const name = cleanText(body?.name, LIMITS.name);
  const email = cleanText(body?.email, LIMITS.email);
  const subject = cleanText(body?.subject, LIMITS.subject) || 'General enquiry';
  const message = cleanMultiline(body?.message, LIMITS.message);

  if (!name || !message) {
    return NextResponse.json({ ok: false, error: 'missing_fields' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 });
  }

  const result = await notify({
    kind: 'contact',
    subject: `New message: ${subject}`,
    replyTo: email,
    fields: [
      { label: 'Name', value: name },
      { label: 'Email', value: email },
      { label: 'Subject', value: subject },
      { label: 'Message', value: message },
    ],
  });

  // Configured but every channel failed: say so, so the visitor can retry or
  // email directly instead of believing a message got through that didn't.
  if (!result.demo && !result.delivered) {
    return NextResponse.json({ ok: false, error: 'delivery_failed' }, { status: 502 });
  }

  return NextResponse.json({ ok: true, demo: result.demo });
}
