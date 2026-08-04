import { siteConfig } from '@/config/site';
import { faqs } from '@/lib/data/faq';
import { products } from '@/lib/data/products';

/* ==========================================================================
   FAQ FALLBACK — the assistant without an API key.

   A template that only works once you've signed up for something isn't much
   of a template. With no ANTHROPIC_API_KEY the chat widget still answers, by
   scoring the visitor's question against your FAQ and catalogue. It is honest
   about being a lookup rather than a conversation, and it never invents an
   answer: when nothing scores well enough it hands off to your support email.
   ========================================================================== */

/** Words too common to say anything about what the visitor meant. */
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'is', 'are', 'was', 'were', 'be', 'been',
  'do', 'does', 'did', 'can', 'could', 'will', 'would', 'should', 'i', 'you', 'my', 'your',
  'me', 'we', 'it', 'to', 'of', 'in', 'on', 'for', 'with', 'at', 'by', 'from', 'about',
  'how', 'what', 'when', 'where', 'why', 'which', 'who', 'get', 'got', 'have', 'has',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function score(question: string, haystack: string): number {
  const words = tokenize(question);
  if (words.length === 0) return 0;
  const target = haystack.toLowerCase();
  const hits = words.filter((w) => target.includes(w)).length;
  return hits / words.length;
}

export interface FaqAnswer {
  reply: string;
  /** False when we fell through to "ask a human" — the UI softens the tone. */
  matched: boolean;
}

export function answerFromFaq(question: string): FaqAnswer {
  const contact = siteConfig.ai.handoffEmail.trim() || siteConfig.email;

  let best: { text: string; value: number } | null = null;

  for (const faq of faqs) {
    const value = score(question, `${faq.question} ${faq.answer} ${faq.category ?? ''}`);
    if (!best || value > best.value) best = { text: faq.answer, value };
  }

  // A product question ("do you have the merino sweater in large?") often
  // beats every FAQ entry — check the catalogue too and prefer the better hit.
  for (const product of products.slice(0, 60)) {
    const value = score(
      question,
      `${product.title} ${product.tagline ?? ''} ${product.tags?.join(' ') ?? ''}`,
    );
    if (value > 0.5 && (!best || value > best.value)) {
      const stock =
        product.stock <= 0 ? 'It’s sold out right now.' : 'It’s in stock and ready to ship.';
      best = {
        text: `${product.title} is ${product.price} ${siteConfig.defaultCurrency}${
          product.sizes?.length ? `, available in ${product.sizes.join(', ')}` : ''
        }. ${stock} You can see it at /products/${product.slug}.`,
        value,
      };
    }
  }

  if (best && best.value >= 0.4) {
    return { reply: best.text, matched: true };
  }

  return {
    reply: `I’m not sure about that one — I’d rather point you to a human than guess. Email ${contact}${
      siteConfig.phone ? ` or call ${siteConfig.phone}` : ''
    } and we’ll come straight back to you.`,
    matched: false,
  };
}
