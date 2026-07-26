import type { NextRequest } from 'next/server';
import {
  ADMIN_LOGIN_LIMIT,
  rateLimit,
  rateLimitPeek,
  rateLimitReset,
} from '@/lib/rate-limit';
import {
  ADMIN_COOKIE,
  createSessionToken,
  timingSafeEqualStr,
  verifySessionToken,
} from './session';

/* ==========================================================================
   ADMIN AUTH — server-side helpers for the /api/admin/* routes.

   Security model (see SECURITY.md):
   - The studio only exists when ADMIN_PASSWORD is set. No password, no admin
     surface — a fresh deploy exposes nothing.
   - Login is rate-limited per IP and compares constant-time, so the password
     can't be brute-forced or timed.
   - Config WRITES are additionally restricted to `next dev` on your machine:
     the studio edits source files, which only makes sense (and only persists)
     locally. A production deployment is immutable by design.
   ========================================================================== */

export function adminPassword(): string | undefined {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.length > 0 ? pw : undefined;
}

export function adminEnabled(): boolean {
  return adminPassword() !== undefined;
}

/** File writes are only allowed while developing locally. */
export function writesAllowed(): boolean {
  return process.env.NODE_ENV === 'development';
}

/* ---- Login rate limiting --------------------------------------------------
   Backed by the shared per-IP limiter in src/lib/rate-limit.ts, which every
   public write endpoint uses. Only FAILED attempts are counted here (see
   the login route), so a legitimate admin is never locked out by working.  */

export function loginBlocked(req: NextRequest): { blocked: boolean; retryAfterS: number } {
  const { ok, retryAfterS } = rateLimitPeek(ADMIN_LOGIN_LIMIT, req);
  return { blocked: !ok, retryAfterS };
}

export function recordFailedLogin(req: NextRequest): void {
  rateLimit(ADMIN_LOGIN_LIMIT, req);
}

export function clearFailedLogins(req: NextRequest): void {
  rateLimitReset(ADMIN_LOGIN_LIMIT, req);
}

/* ---- Password + session ---------------------------------------------------- */

export async function checkPassword(candidate: unknown): Promise<boolean> {
  const expected = adminPassword();
  if (!expected || typeof candidate !== 'string') return false;
  // Constant-time compare (length-safe) so timing reveals nothing.
  return timingSafeEqualStr(candidate, expected);
}

export async function issueSession(): Promise<{ name: string; value: string; options: object }> {
  const token = await createSessionToken(adminPassword()!);
  return {
    name: ADMIN_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 8 * 60 * 60,
    },
  };
}

/**
 * Gate an /api/admin route. Returns null when the request carries a valid
 * session (and, for mutations, a same-origin `Origin` header — CSRF guard);
 * otherwise an error descriptor for the route to turn into a response.
 */
export async function requireAdmin(
  req: NextRequest,
  { mutation = false }: { mutation?: boolean } = {},
): Promise<{ status: number; error: string } | null> {
  if (!adminEnabled()) {
    return { status: 404, error: 'admin_disabled' };
  }
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!(await verifySessionToken(token, adminPassword()))) {
    return { status: 401, error: 'unauthorized' };
  }
  if (mutation) {
    const origin = req.headers.get('origin');
    // Browsers always send Origin on cross-site POSTs; require it to match.
    if (!origin || new URL(origin).host !== req.nextUrl.host) {
      return { status: 403, error: 'bad_origin' };
    }
  }
  return null;
}
