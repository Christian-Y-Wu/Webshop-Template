import type { NextRequest } from 'next/server';

/* ==========================================================================
   RATE LIMITING — a small per-IP fixed-window counter.

   Shared by every public write endpoint (admin login, contact, newsletter)
   so they all throttle the same way instead of each inventing its own.

   Storage is in-memory, which is the right trade-off for this template: it
   needs no database, survives nothing, and is per-instance. That is enough
   to stop a bored script and an accidental double-submit. If you scale the
   store to several serverless instances, swap the Map for a shared store
   (Upstash Redis, Vercel KV) — the exported functions are the only thing the
   routes touch, so nothing else has to change.
   ========================================================================== */

export interface RateLimitRule {
  /** Distinct namespace so two endpoints never share a counter. */
  name: string;
  /** How many requests are allowed inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  ok: boolean;
  /** Requests left in the current window (0 once blocked). */
  remaining: number;
  /** Seconds until the window resets — the `Retry-After` value. */
  retryAfterS: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/* Buckets are only ever added on write, so a long-running server would grow
   the Map forever. Sweeping expired entries on every 500th write keeps it
   bounded without a timer that would hold a serverless instance awake. */
let writes = 0;
const SWEEP_EVERY = 500;

function sweep(now: number) {
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}

/**
 * Best-effort client IP. Behind Vercel/Cloudflare the left-most
 * `x-forwarded-for` entry is the real client; locally there is no header at
 * all, so everything shares the `local` bucket (fine — it's one developer).
 *
 * This is spoofable by a determined attacker sending their own
 * `x-forwarded-for`. That's accepted: the limiter exists to blunt casual
 * abuse and accidental floods, not to be an authentication boundary.
 */
export function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local'
  );
}

function bucketKey(rule: RateLimitRule, id: string) {
  return `${rule.name}:${id}`;
}

/**
 * Count one request against `rule` and report whether it may proceed.
 * Call this once per request that should be limited.
 */
export function rateLimit(rule: RateLimitRule, req: NextRequest): RateLimitResult {
  return rateLimitById(rule, clientIp(req));
}

/** Same as `rateLimit`, but for a caller that already knows the identity. */
export function rateLimitById(rule: RateLimitRule, id: string): RateLimitResult {
  const now = Date.now();
  if (++writes % SWEEP_EVERY === 0) sweep(now);

  const key = bucketKey(rule, id);
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return { ok: true, remaining: rule.limit - 1, retryAfterS: 0 };
  }

  bucket.count += 1;
  if (bucket.count > rule.limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterS: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  return { ok: true, remaining: rule.limit - bucket.count, retryAfterS: 0 };
}

/** Peek at a bucket without counting the request against it. */
export function rateLimitPeek(rule: RateLimitRule, req: NextRequest): RateLimitResult {
  const bucket = buckets.get(bucketKey(rule, clientIp(req)));
  const now = Date.now();
  if (!bucket || now > bucket.resetAt) {
    return { ok: true, remaining: rule.limit, retryAfterS: 0 };
  }
  if (bucket.count >= rule.limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterS: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  return { ok: true, remaining: rule.limit - bucket.count, retryAfterS: 0 };
}

/** Forget a bucket — e.g. after a successful login. */
export function rateLimitReset(rule: RateLimitRule, req: NextRequest): void {
  buckets.delete(bucketKey(rule, clientIp(req)));
}

/** Test-only: drop every bucket so cases can't leak into each other. */
export function __resetRateLimits(): void {
  buckets.clear();
  writes = 0;
}

/* ---- The rules the app actually uses -------------------------------------- */

/** Admin password guesses: deliberately tight. */
export const ADMIN_LOGIN_LIMIT: RateLimitRule = {
  name: 'admin-login',
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

/** Contact messages: generous for a human, useless for a spam bot. */
export const CONTACT_LIMIT: RateLimitRule = {
  name: 'contact',
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

/** Newsletter sign-ups: a visitor legitimately does this once. */
export const NEWSLETTER_LIMIT: RateLimitRule = {
  name: 'newsletter',
  limit: 10,
  windowMs: 10 * 60 * 1000,
};

/** Chat messages: a real conversation, not a way to spend someone's AI budget. */
export const CHAT_LIMIT: RateLimitRule = {
  name: 'chat',
  limit: 30,
  windowMs: 10 * 60 * 1000,
};

/** Admin copy generation: already behind a login, capped against runaway loops. */
export const AI_ASSIST_LIMIT: RateLimitRule = {
  name: 'ai-assist',
  limit: 40,
  windowMs: 10 * 60 * 1000,
};
