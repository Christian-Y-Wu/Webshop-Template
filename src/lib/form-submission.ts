/* ==========================================================================
   PUBLIC FORM HELPERS — shared by /api/contact and /api/newsletter.

   Anything a stranger can POST to needs the same four things: sane length
   caps, a real-looking email, a spam trap, and a same-origin check. Keeping
   them here means both routes get all four and can't drift apart.
   ========================================================================== */

/** Field length caps. Long enough for a real message, short enough to be safe. */
export const LIMITS = {
  name: 120,
  email: 254, // RFC 5321 maximum
  subject: 160,
  message: 5000,
} as const;

/**
 * Pragmatic email check: one "@", something either side, a dot in the domain,
 * no whitespace. Deliberately not RFC-complete — over-strict patterns reject
 * valid addresses, and only actually sending mail proves an address works.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= LIMITS.email && EMAIL_RE.test(value.trim());
}

/**
 * Replace control characters with spaces. CR/LF in a subject or address line
 * is the first ingredient of email header injection, and none of the other
 * control codes are ever meaningful in form input. Written as a codepoint
 * scan rather than a regex so the intent stays readable.
 */
function stripControl(value: string, keepNewlines: boolean): string {
  let out = '';
  for (const char of value) {
    const code = char.codePointAt(0)!;
    if (keepNewlines && code === 10) out += '\n';
    else if (code < 32 || code === 127) out += ' ';
    else out += char;
  }
  return out;
}

/** Trim, strip control characters, and cap to `max`. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return stripControl(value, false).trim().slice(0, max);
}

/** Same, but keeps newlines — a message body is allowed to have paragraphs. */
export function cleanMultiline(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return stripControl(value.replace(/\r\n?/g, '\n'), true).trim().slice(0, max);
}

/**
 * Honeypot: the forms render a field that is hidden from people and left
 * empty by every real visitor. Bots fill in every input they find, so a
 * non-empty value here is a bot with near-certainty.
 *
 * The route answers such requests with a normal success response — telling a
 * spammer they were caught just teaches them to try again differently.
 */
export const HONEYPOT_FIELD = 'company_website';

export function isBot(body: Record<string, unknown> | null): boolean {
  const trap = body?.[HONEYPOT_FIELD];
  return typeof trap === 'string' && trap.trim().length > 0;
}

/**
 * Reject cross-site posts. Browsers always attach `Origin` to a cross-origin
 * POST, so a mismatch means the request did not come from the storefront.
 * A missing header is allowed: non-browser clients (curl, uptime checks,
 * a native app) legitimately omit it and the rate limiter still covers them.
 */
export function sameOrigin(origin: string | null, host: string): boolean {
  if (!origin) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
