'use client';

import { useState } from 'react';
import { AlertTriangle, Check, Info, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ==========================================================================
   Admin Studio form primitives — small, dependency-free building blocks so
   the big settings form and the product editor stay readable.
   ========================================================================== */

export function Section({
  id,
  title,
  description,
  children,
  /** Small status chip in the header — e.g. "Live", "Needs a key". */
  badge,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-card border border-line bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-serif text-xl">{title}</h2>
        {badge}
      </div>
      {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

/** Status chip used in section headers and next to provider choices. */
export function StatusChip({
  tone = 'neutral',
  children,
}: {
  tone?: 'ok' | 'warn' | 'neutral';
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide',
        tone === 'ok' && 'bg-success/10 text-success',
        tone === 'warn' && 'bg-highlight/20 text-ink-soft',
        tone === 'neutral' && 'bg-surface-muted text-ink-muted',
      )}
    >
      {children}
    </span>
  );
}

/** An inline note — context that isn't an error and isn't a field hint. */
export function Callout({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warn';
  children: React.ReactNode;
}) {
  const Icon = tone === 'warn' ? AlertTriangle : Info;
  return (
    <div
      className={cn(
        'flex gap-2.5 rounded-xl border px-4 py-3 text-sm',
        tone === 'warn' ? 'border-highlight/40 bg-highlight/10 text-ink-soft' : 'border-line bg-surface-muted text-ink-soft',
      )}
    >
      <Icon size={16} className="mt-0.5 shrink-0 text-ink-muted" />
      <div className="min-w-0 [&_a]:underline">{children}</div>
    </div>
  );
}

/**
 * A grid of selectable cards — the studio's answer to a radio group that has
 * to explain itself. Used for store type, store mode, themes, analytics and
 * payment providers, so all of those choices look and behave the same.
 */
export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: {
  options: {
    value: T;
    label: string;
    description?: string;
    /** Optional leading visual: an emoji, swatches, an icon. */
    visual?: React.ReactNode;
    /** Optional trailing status chip. */
    badge?: React.ReactNode;
  }[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 3 | 4;
}) {
  return (
    <div
      className={cn(
        'grid gap-2 sm:grid-cols-2',
        columns === 3 && 'lg:grid-cols-3',
        columns === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-card border p-3.5 text-left transition-colors',
              active ? 'border-ink bg-surface-muted' : 'border-line bg-surface hover:border-ink/40',
            )}
          >
            {option.visual && <span className="mb-2 block">{option.visual}</span>}
            <span className="flex items-center justify-between gap-2 text-sm font-medium text-ink">
              <span className="min-w-0">{option.label}</span>
              <span className="flex shrink-0 items-center gap-1.5">
                {option.badge}
                {active && <Check size={14} className="text-accent" />}
              </span>
            </span>
            {option.description && (
              <span className="mt-1 block text-[11px] leading-snug text-ink-muted">{option.description}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * "Write this for me" — drafts copy with Claude and drops it straight into the
 * form fields. Nothing is saved: the owner reads it, edits it, and presses
 * Save like any other change. Hidden unless the server has an API key.
 */
export function AiAssist({
  task,
  label = 'Write this for me',
  briefPlaceholder,
  onApply,
}: {
  task: string;
  label?: string;
  briefPlaceholder: string;
  onApply: (fields: Record<string, string>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, brief }),
      });
      const data = await res.json();
      if (!res.ok || !data.fields) {
        setError(
          data.error === 'no_api_key'
            ? 'Add ANTHROPIC_API_KEY to .env.local and restart the dev server.'
            : 'Couldn’t draft that. Try again, or write it yourself — you’ll do it better anyway.',
        );
        return;
      }
      onApply(data.fields as Record<string, string>);
      setOpen(false);
      setBrief('');
    } catch {
      setError('Couldn’t reach the studio API.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-ghost text-xs text-ink-soft hover:text-ink"
      >
        <Sparkles size={14} /> {label}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface-muted p-3">
      <label className="block text-xs font-medium text-ink">
        Tell it about your store — the more specific, the better the draft.
      </label>
      <textarea
        rows={3}
        autoFocus
        value={brief}
        onChange={(e) => setBrief(e.target.value)}
        placeholder={briefPlaceholder}
        className="input mt-2 resize-y text-sm"
      />
      {error && <p className="mt-2 text-xs text-sale">{error}</p>}
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={generate} disabled={busy} className="btn-primary px-4 py-2 text-xs">
          {busy && <Loader2 size={13} className="animate-spin" />}
          {busy ? 'Drafting…' : 'Draft it'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="btn-ghost px-3 py-2 text-xs"
        >
          Cancel
        </button>
        <span className="text-[11px] text-ink-muted">Fills the fields below — nothing is saved yet.</span>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn('input', props.className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cn('input resize-y', props.className)} />;
}

export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: number | '' | undefined;
  onChange: (v: number | '') => void;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      {...props}
      className={cn('input', props.className)}
    />
  );
}

export function Select({
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  options: { value: string; label: string }[];
}) {
  return (
    <select {...props} className={cn('input appearance-none', props.className)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3 text-left transition-colors hover:border-ink/40"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-ink-muted">{description}</span>}
      </span>
      <span
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}

export function Chips({
  options,
  selected,
  onToggle,
}: {
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(o.value)}
            className={cn(
              'rounded-pill border px-3.5 py-1.5 text-sm transition-colors',
              active
                ? 'border-ink bg-ink text-canvas'
                : 'border-line bg-surface text-ink-soft hover:border-ink/40',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Inline problem list returned by the save APIs. */
export function Problems({ problems }: { problems: string[] }) {
  if (problems.length === 0) return null;
  return (
    <div className="rounded-xl border border-sale/30 bg-sale/5 px-4 py-3 text-sm text-sale">
      <p className="font-medium">Couldn&rsquo;t save:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {problems.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    </div>
  );
}
