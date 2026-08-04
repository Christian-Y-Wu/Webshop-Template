import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { siteConfig } from '@/config/site';
import { requireAdmin } from '@/lib/admin/auth';
import { AI_ASSIST_LIMIT, rateLimit } from '@/lib/rate-limit';

/* ==========================================================================
   POST /api/admin/ai — the studio's "write this for me" button.

   Staring at an empty hero headline is the single biggest reason a store never
   launches. This drafts the copy from what the owner already knows: the brand
   name, what they sell, and a sentence of direction.

   It writes into the FORM, never to disk. Nothing is saved until the owner
   reads it, edits it and presses Save — the copy is a starting point, and the
   owner stays the author.

   Admin-only, rate-limited, and a no-op without ANTHROPIC_API_KEY.
   ========================================================================== */

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Each task names the fields it writes, and how to brief the model. */
const TASKS = {
  brand: {
    label: 'brand copy',
    fields: {
      tagline: 'One line under the brand name. Max 70 characters. Concrete, not slogan-y.',
      description:
        'Two sentences for search results and social cards. Says what the store sells and who it is for. Max 300 characters.',
    },
  },
  hero: {
    label: 'homepage hero',
    fields: {
      eyebrow: 'Small uppercase line above the headline. 2–4 words.',
      heading: 'The headline. Max 60 characters. A promise or a point of view, not a category name.',
      subheading: 'One supporting sentence. Max 160 characters.',
      primaryCtaLabel: 'Main button label. 2–3 words, an action.',
      secondaryCtaLabel: 'Secondary button label. 2–3 words.',
    },
  },
  story: {
    label: 'founder story',
    fields: {
      title: 'A headline for the story section. Max 80 characters.',
      text: 'Two short paragraphs, separated by a blank line. Honest and specific. Max 700 characters.',
      quote: 'A single line the founder would actually say. No quotation marks. Max 120 characters.',
    },
  },
  newsletter: {
    label: 'newsletter band',
    fields: {
      heading: 'The sign-up headline. Max 60 characters.',
      text: 'One sentence on what subscribers get. Max 160 characters.',
    },
  },
  product: {
    label: 'product copy',
    fields: {
      tagline: 'A short marketing line for product cards. Max 60 characters.',
      description:
        'One paragraph: what it is, what it is made of, why it is good. Specific and unhyped. Max 600 characters.',
    },
  },
} as const;

type TaskKey = keyof typeof TASKS;

const SYSTEM = `You write copy for independent online shops.

Rules, in order of importance:
1. Never invent facts. No made-up awards, customer counts, ratings, press mentions, materials, certifications or delivery promises. If you don't know something, write around it.
2. Write like a person who makes the thing, not like a marketing department. Plain words, concrete nouns, no "elevate your everyday", no "curated", no "unlock".
3. Respect the length limits exactly — this copy goes into fixed layouts.
4. Match the language the owner briefed you in.
5. Return only the requested fields. No commentary.`;

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req, { mutation: true });
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  if (!siteConfig.ai.copyAssist) {
    return NextResponse.json({ error: 'assist_disabled' }, { status: 403 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'no_api_key' }, { status: 400 });
  }

  const limit = rateLimit(AI_ASSIST_LIMIT, req);
  if (!limit.ok) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const task = TASKS[body?.task as TaskKey] ? (body.task as TaskKey) : null;
  if (!task) {
    return NextResponse.json({ error: 'unknown_task' }, { status: 400 });
  }

  const brief = typeof body?.brief === 'string' ? body.brief.slice(0, 2000) : '';
  const spec = TASKS[task];

  const schema = {
    type: 'object',
    properties: Object.fromEntries(
      Object.entries(spec.fields).map(([key, guidance]) => [key, { type: 'string', description: guidance }]),
    ),
    required: Object.keys(spec.fields),
    additionalProperties: false,
  };

  const prompt = [
    `Write the ${spec.label} for this store.`,
    '',
    `Store name: ${siteConfig.name}`,
    siteConfig.tagline ? `Current tagline: ${siteConfig.tagline}` : '',
    siteConfig.description ? `Current description: ${siteConfig.description}` : '',
    `Store type: ${siteConfig.storeMode === 'single' ? 'a single hero product' : 'a full catalogue'}`,
    '',
    brief
      ? `What the owner told you:\n${brief}`
      : 'The owner gave no extra direction — work from the name and existing copy above, and keep it general enough to be true.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: siteConfig.ai.model,
      max_tokens: 1500,
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema },
      },
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    });

    if (response.stop_reason === 'refusal') {
      return NextResponse.json({ error: 'refused' }, { status: 400 });
    }

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');

    const fields = JSON.parse(text) as Record<string, string>;
    // Only hand back the fields this task is allowed to write, so a surprising
    // response can never set something the form didn't ask for.
    const allowed = Object.fromEntries(
      Object.keys(spec.fields)
        .filter((key) => typeof fields[key] === 'string')
        .map((key) => [key, fields[key].trim()]),
    );

    return NextResponse.json({ fields: allowed });
  } catch (error) {
    console.error('[admin/ai] generation failed:', error);
    return NextResponse.json({ error: 'generation_failed' }, { status: 502 });
  }
}
