import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetRateLimits,
  rateLimitById,
  type RateLimitRule,
} from '@/lib/rate-limit';

const RULE: RateLimitRule = { name: 'test', limit: 3, windowMs: 60_000 };

beforeEach(() => {
  __resetRateLimits();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('rateLimitById', () => {
  it('allows requests up to the limit and reports what is left', () => {
    expect(rateLimitById(RULE, 'a')).toMatchObject({ ok: true, remaining: 2 });
    expect(rateLimitById(RULE, 'a')).toMatchObject({ ok: true, remaining: 1 });
    expect(rateLimitById(RULE, 'a')).toMatchObject({ ok: true, remaining: 0 });
  });

  it('blocks the request that exceeds the limit and says how long to wait', () => {
    for (let i = 0; i < RULE.limit; i++) rateLimitById(RULE, 'a');
    const blocked = rateLimitById(RULE, 'a');
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterS).toBeGreaterThan(0);
    expect(blocked.retryAfterS).toBeLessThanOrEqual(60);
  });

  it('keeps identities in separate buckets', () => {
    for (let i = 0; i < RULE.limit + 1; i++) rateLimitById(RULE, 'a');
    expect(rateLimitById(RULE, 'a').ok).toBe(false);
    expect(rateLimitById(RULE, 'b').ok).toBe(true);
  });

  it('keeps rules in separate buckets, so one endpoint cannot exhaust another', () => {
    const other: RateLimitRule = { name: 'other', limit: 3, windowMs: 60_000 };
    for (let i = 0; i < RULE.limit + 1; i++) rateLimitById(RULE, 'a');
    expect(rateLimitById(RULE, 'a').ok).toBe(false);
    expect(rateLimitById(other, 'a').ok).toBe(true);
  });

  it('starts a fresh window once the old one expires', () => {
    for (let i = 0; i < RULE.limit + 1; i++) rateLimitById(RULE, 'a');
    expect(rateLimitById(RULE, 'a').ok).toBe(false);

    vi.advanceTimersByTime(RULE.windowMs + 1);

    expect(rateLimitById(RULE, 'a')).toMatchObject({ ok: true, remaining: RULE.limit - 1 });
  });
});
