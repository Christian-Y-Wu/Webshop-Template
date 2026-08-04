import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { siteConfig } from '@/config/site';
import { answerFromFaq } from '@/lib/ai/faq-answer';
import { buildSystemPrompt } from '@/lib/ai/store-context';
import { CHAT_LIMIT, rateLimit } from '@/lib/rate-limit';

/* ==========================================================================
   POST /api/chat — the storefront assistant.

   Three layers, in order:
     1. Feature off        → 404. Nothing to talk to.
     2. No ANTHROPIC_API_KEY (or ai.enabled false) → the FAQ fallback answers,
        so the widget is useful on a fresh clone with no accounts signed up for.
     3. Key present        → Claude answers, grounded in the store's own
        catalogue, policies and FAQ (see src/lib/ai/store-context.ts).

   The API key is read server-side only and never reaches the browser. Requests
   are rate-limited per IP, the history is capped, and the reply is capped —
   an abandoned tab can't run up a bill.
   ========================================================================== */

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** Turns of history kept. Enough for context, short enough to stay cheap. */
const MAX_TURNS = 12;
const MAX_MESSAGE_CHARS = 1500;
const MAX_REPLY_TOKENS = 700;

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

function sanitizeTurns(input: unknown): ChatTurn[] {
  if (!Array.isArray(input)) return [];
  const turns = input
    .map((raw): ChatTurn | null => {
      const turn = raw as Record<string, unknown>;
      const role = turn?.role === 'assistant' ? 'assistant' : turn?.role === 'user' ? 'user' : null;
      const content = typeof turn?.content === 'string' ? turn.content.trim().slice(0, MAX_MESSAGE_CHARS) : '';
      return role && content ? { role, content } : null;
    })
    .filter((t): t is ChatTurn => t !== null)
    .slice(-MAX_TURNS);

  // The Messages API needs the conversation to start with the shopper.
  const firstUser = turns.findIndex((t) => t.role === 'user');
  return firstUser === -1 ? [] : turns.slice(firstUser);
}

export async function POST(req: NextRequest) {
  if (!siteConfig.features.liveChat) {
    return NextResponse.json({ error: 'chat_disabled' }, { status: 404 });
  }

  const limit = rateLimit(CHAT_LIMIT, req);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'rate_limited', reply: 'That’s a lot of questions at once — give me a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterS) } },
    );
  }

  const body = await req.json().catch(() => null);
  const turns = sanitizeTurns(body?.messages);
  if (turns.length === 0) {
    return NextResponse.json({ error: 'empty_message' }, { status: 400 });
  }
  const question = turns[turns.length - 1].content;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!siteConfig.ai.enabled || !apiKey) {
    const { reply, matched } = answerFromFaq(question);
    return NextResponse.json({ reply, source: matched ? 'faq' : 'handoff' });
  }

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: siteConfig.ai.model,
      max_tokens: MAX_REPLY_TOKENS,
      // Shop questions don't need deep reasoning, and a shopper is waiting:
      // low effort keeps replies fast and cheap without hurting the answers.
      output_config: { effort: 'low' },
      system: [
        {
          type: 'text',
          text: buildSystemPrompt(),
          // The catalogue and policies are identical on every message, so cache
          // the prefix — after the first question each reply costs a fraction.
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: turns,
    });

    if (response.stop_reason === 'refusal') {
      const { reply } = answerFromFaq(question);
      return NextResponse.json({ reply, source: 'handoff' });
    }

    const reply = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim();

    if (!reply) {
      const fallback = answerFromFaq(question);
      return NextResponse.json({ reply: fallback.reply, source: 'handoff' });
    }
    return NextResponse.json({ reply, source: 'ai' });
  } catch (error) {
    // Never leave the shopper staring at a broken widget: fall back to the
    // FAQ lookup and log the real reason for whoever runs the store.
    console.error('[chat] Claude request failed:', error);
    const { reply } = answerFromFaq(question);
    return NextResponse.json({ reply, source: 'faq' });
  }
}
