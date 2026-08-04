import { describe, expect, it } from 'vitest';
import { siteConfig } from '@/config/site';
import { answerFromFaq } from './faq-answer';

/* The no-API-key path. It has to be useful enough to ship on a fresh clone and
   honest enough never to invent an answer — those two together are the whole
   point of the fallback. */

describe('answerFromFaq', () => {
  it('answers a question that matches the FAQ', () => {
    const { reply, matched } = answerFromFaq('How long does shipping take?');
    expect(matched).toBe(true);
    expect(reply.toLowerCase()).toContain('business days');
  });

  it('matches on meaning-bearing words, not on question words', () => {
    // "how do i" appears in half the FAQ — the match has to come from "return".
    const { matched, reply } = answerFromFaq('how do I return something');
    expect(matched).toBe(true);
    expect(reply.toLowerCase()).toMatch(/return|exchange/);
  });

  it('hands off instead of guessing when nothing matches', () => {
    const { reply, matched } = answerFromFaq('Do you sell replacement zips for luggage?');
    expect(matched).toBe(false);
    expect(reply).toContain(siteConfig.email);
  });

  it('hands off on an empty or meaningless question', () => {
    expect(answerFromFaq('???').matched).toBe(false);
    expect(answerFromFaq('').matched).toBe(false);
  });

  it('answers product questions with the real price and link', () => {
    const product = siteConfig.storeMode ? 'Aria Merino Sweater' : '';
    const { reply } = answerFromFaq(`Tell me about the ${product}`);
    expect(reply).toContain('/products/');
    expect(reply).toContain(siteConfig.defaultCurrency);
  });
});
