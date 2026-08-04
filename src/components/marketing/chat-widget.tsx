'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Loader2, MessageCircle, Sparkles, X } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { useUI } from '@/components/providers/ui-provider';
import { cn } from '@/lib/utils';

/* ==========================================================================
   CHAT WIDGET — the storefront assistant.

   Talks to /api/chat, which answers with Claude when ANTHROPIC_API_KEY is set
   and falls back to matching against your FAQ when it isn't. Either way the
   widget behaves identically, so a fresh clone has a working help button on
   day one and gets smarter the moment you add a key.

   Switch it off entirely under Features → Chat widget.
   ========================================================================== */

interface Message {
  role: 'user' | 'assistant';
  content: string;
  /** How the reply was produced — drives the "answered from our FAQ" note. */
  source?: 'ai' | 'faq' | 'handoff';
}

/**
 * Render an assistant reply, turning the /products/... and /collections/...
 * paths the assistant is told to cite into real links. Deliberately narrow:
 * only same-site paths become links, so nothing the model writes can navigate
 * a shopper off to somewhere unexpected.
 */
function ReplyText({ text }: { text: string }) {
  const parts = text.split(/(\/(?:products|collections|pages)\/[a-z0-9-]+)/gi);
  return (
    <>
      {parts.map((part, i) =>
        /^\/(products|collections|pages)\//i.test(part) ? (
          <Link key={i} href={part} className="font-medium text-accent underline underline-offset-2">
            {part}
          </Link>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function ChatWidget() {
  const { stickyBarVisible } = useUI();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { ai, name } = siteConfig;
  const assistant = ai.assistantName || 'Assistant';

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  if (!siteConfig.features.liveChat) return null;

  async function send(text: string) {
    const question = text.trim();
    if (!question || sending) return;

    const history = [...messages, { role: 'user' as const, content: question }];
    setMessages(history);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            data.reply ??
            `Sorry — I couldn’t reach our help desk just then. Email ${siteConfig.email} and we’ll pick it up from there.`,
          source: data.source,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Something went wrong on my side. Email ${siteConfig.email} and a human will help you out.`,
          source: 'handoff',
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'fixed right-4 z-[var(--z-popover)] grid h-14 w-14 place-items-center rounded-full bg-ink text-canvas shadow-lift transition-transform hover:scale-105',
          stickyBarVisible ? 'bottom-20' : 'bottom-4',
        )}
        aria-label={open ? 'Close chat' : `Chat with ${assistant}`}
        aria-expanded={open}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label={`${assistant} chat`}
            className={cn(
              'fixed right-4 z-[var(--z-popover)] flex max-h-[min(70vh,560px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-pop',
              stickyBarVisible ? 'bottom-36' : 'bottom-20',
            )}
          >
            {/* Header */}
            <div className="flex items-center gap-3 bg-ink p-4 text-canvas">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
                <Sparkles size={17} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {name} {assistant}
                </p>
                <p className="text-xs text-canvas/60">Answers about products, shipping and returns</p>
              </div>
            </div>

            {/* Transcript */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-surface-muted px-3.5 py-2.5 text-sm text-ink-soft">
                {ai.greeting}
              </div>

              {messages.map((message, i) => (
                <div
                  key={i}
                  className={cn(
                    'max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm',
                    message.role === 'user'
                      ? 'ml-auto rounded-tr-sm bg-ink text-canvas'
                      : 'rounded-tl-sm bg-surface-muted text-ink-soft',
                  )}
                >
                  {message.role === 'assistant' ? <ReplyText text={message.content} /> : message.content}
                </div>
              ))}

              {sending && (
                <div className="flex max-w-[88%] items-center gap-2 rounded-2xl rounded-tl-sm bg-surface-muted px-3.5 py-2.5 text-sm text-ink-muted">
                  <Loader2 size={14} className="animate-spin" /> Thinking…
                </div>
              )}

              {/* Quick replies, until the shopper starts typing their own. */}
              {messages.length === 0 && ai.suggestions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {ai.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => send(suggestion)}
                      className="rounded-pill border border-line px-3 py-1.5 text-xs text-ink-soft transition-colors hover:border-ink hover:text-ink"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              className="flex items-center gap-2 border-t border-line p-3"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about sizing, shipping, anything…"
                aria-label="Your message"
                maxLength={1500}
                className="input py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-canvas transition-opacity disabled:opacity-40"
              >
                <ArrowUp size={17} />
              </button>
            </form>
            <p className="border-t border-line bg-canvas px-4 py-2 text-[11px] text-ink-muted">
              Automated replies — double-check anything important with{' '}
              <a href={`mailto:${ai.handoffEmail || siteConfig.email}`} className="underline">
                {ai.handoffEmail || siteConfig.email}
              </a>
              .
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
