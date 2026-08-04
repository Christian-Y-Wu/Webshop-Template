'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, PartyPopper } from 'lucide-react';
import {
  FONT_PRESET_CATALOG,
  PAYMENT_PROVIDER_CATALOG,
  STORE_TYPE_CATALOG,
  THEME_CATALOG,
  type ColorModeDefault,
  type FontPreset,
  type PaymentProvider,
  type SiteTheme,
  type StoreSettings,
  type StoreTypeKey,
} from '@/config/settings-schema';
import {
  AiAssist,
  Callout,
  Field,
  OptionCards,
  Problems,
  Select,
  StatusChip,
  TextArea,
  TextInput,
  Toggle,
} from '@/components/admin/ui';
import { draftFromConfig, toSettings, type SettingsDraft } from '@/components/admin/draft';
import type { AdminConfig, SaveResult } from '@/components/admin/use-admin-config';
import { cn } from '@/lib/utils';

/* ==========================================================================
   SETUP WIZARD — from a fresh clone to a store that's yours, in five steps.

   The full studio has every setting in the template; that's the point of it,
   and it's also why it's the wrong first screen. This asks only what can't be
   guessed, in the order the decisions actually depend on each other, and
   writes exactly the same store-settings.json when you're done.

   Nothing is saved until the last step: the whole wizard edits one draft, so
   backing out costs nothing and you can leave at any point and use the studio
   instead. Everything it doesn't ask about keeps its current value.
   ========================================================================== */

const STEPS = ['Store type', 'Brand', 'Design', 'Payments', 'Assistant'] as const;

export function SetupWizard({
  config,
  onSave,
}: {
  config: AdminConfig;
  onSave: (settings: StoreSettings) => Promise<SaveResult>;
}) {
  const [draft, setDraft] = useState<SettingsDraft>(() => draftFromConfig(config));
  const [step, setStep] = useState(0);
  const [storeType, setStoreType] = useState<StoreTypeKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const patch = (update: Partial<SettingsDraft>) => setDraft((prev) => ({ ...prev, ...update }));

  /** Apply a whole store-type starter, exactly as the studio does. */
  const chooseStoreType = (key: StoreTypeKey) => {
    const type = STORE_TYPE_CATALOG.find((t) => t.key === key);
    if (!type) return;
    setStoreType(key);
    const s = type.settings;
    setDraft((prev) => ({
      ...prev,
      ...(s.tagline !== undefined ? { tagline: s.tagline } : {}),
      ...(s.storeMode !== undefined ? { storeMode: s.storeMode } : {}),
      ...(s.theme !== undefined ? { theme: s.theme } : {}),
      ...(s.fontPreset !== undefined ? { fontPreset: s.fontPreset } : {}),
      hero: { ...prev.hero, ...s.hero },
      announcements: s.announcements ? s.announcements.map((a) => ({ ...a })) : prev.announcements,
      homeSections: { ...prev.homeSections, ...s.homeSections },
      features: { ...prev.features, ...s.features },
      trust: { ...prev.trust, ...s.trust },
    }));
  };

  const missingFor = (provider: PaymentProvider) =>
    config.meta.paymentProviders?.find((p) => p.value === provider)?.missing ?? [];

  const finish = async () => {
    setSaving(true);
    setProblems([]);
    const result = await onSave(toSettings({ ...draft, setupComplete: true }));
    setSaving(false);
    if (result.ok) setDone(true);
    else setProblems(result.problems);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success">
          <PartyPopper size={26} />
        </span>
        <h2 className="mt-5 font-serif text-2xl">{draft.name} is set up</h2>
        <p className="mt-2 text-sm text-ink-soft">
          Your answers are saved to <code>src/config/store-settings.json</code>. Everything else in the template
          keeps working with sensible defaults until you change it.
        </p>
        <div className="mt-7 space-y-2 text-left">
          {[
            { href: '/admin/products', title: 'Add your products', body: 'Replace the demo catalogue with the real thing.' },
            { href: '/admin', title: 'Open the full studio', body: 'Every remaining setting — imagery, discounts, SEO, analytics.' },
            { href: '/admin/launch', title: 'Run the launch checklist', body: 'What still needs doing before you go live.' },
            { href: '/', title: 'View your store', body: 'See it the way a customer will.' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-left transition-colors hover:border-ink/40"
            >
              <span>
                <span className="block text-sm font-medium text-ink">{item.title}</span>
                <span className="block text-xs text-ink-muted">{item.body}</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-ink-muted" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <ol className="flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(i)}
              className={cn(
                'flex items-center gap-2 rounded-pill border px-3.5 py-1.5 text-xs transition-colors',
                i === step
                  ? 'border-ink bg-ink text-canvas'
                  : i < step
                    ? 'border-line bg-surface text-ink-soft'
                    : 'border-line bg-surface text-ink-muted',
              )}
            >
              {i < step ? <Check size={13} /> : <span className="tabular-nums">{i + 1}</span>}
              {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="rounded-card border border-line bg-surface p-6">
        {/* 1 — Store type */}
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl">What kind of store is this?</h2>
              <p className="mt-1 text-sm text-ink-muted">
                One click sets the design, the homepage layout, the feature mix and some starter copy to match.
                Nothing is locked in — you can change every part of it afterwards.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STORE_TYPE_CATALOG.map((type) => (
                <button
                  key={type.key}
                  type="button"
                  onClick={() => chooseStoreType(type.key)}
                  className={cn(
                    'flex flex-col rounded-card border p-4 text-left transition-colors',
                    storeType === type.key ? 'border-ink bg-surface-muted' : 'border-line bg-canvas hover:border-ink/40',
                  )}
                >
                  <span className="text-2xl" aria-hidden>{type.icon}</span>
                  <span className="mt-2 flex items-center justify-between text-sm font-semibold text-ink">
                    {type.label}
                    {storeType === type.key && <Check size={14} className="text-accent" />}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink-muted">{type.description}</span>
                </button>
              ))}
            </div>
            {!storeType && (
              <p className="text-xs text-ink-muted">
                Not sure? Pick the closest one — it only sets defaults. You can also skip this step.
              </p>
            )}
          </div>
        )}

        {/* 2 — Brand */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl">What’s it called, and where do people reach you?</h2>
              <p className="mt-1 text-sm text-ink-muted">
                The name and tagline show up in the header, the footer, search results and every social share.
              </p>
            </div>
            {config.meta.aiConfigured && draft.ai.copyAssist && (
              <AiAssist
                task="brand"
                label="Draft my tagline and description"
                briefPlaceholder="e.g. Hand-thrown stoneware mugs, made one at a time in Lisbon. For people who cook and care what they drink from."
                onApply={(fields) =>
                  patch({
                    tagline: fields.tagline ?? draft.tagline,
                    description: fields.description ?? draft.description,
                  })
                }
              />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Store name">
                <TextInput value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Your store's name" />
              </Field>
              <Field label="Support email" hint="Where customers — and the assistant — send questions.">
                <TextInput
                  type="email"
                  value={draft.email}
                  onChange={(e) => patch({ email: e.target.value })}
                  placeholder="hello@your-store.com"
                />
              </Field>
            </div>
            <Field label="Tagline" hint="One line. What you sell, said plainly.">
              <TextInput value={draft.tagline} onChange={(e) => patch({ tagline: e.target.value })} placeholder="Considered essentials, made to last" />
            </Field>
            <Field label="Store description" hint="Used by search engines and social cards. Two sentences.">
              <TextArea
                value={draft.description}
                onChange={(e) => patch({ description: e.target.value })}
                placeholder="What you sell, who it's for, and why it's worth buying."
              />
            </Field>
          </div>
        )}

        {/* 3 — Design */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl">How should it look?</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Theme and type pairing re-skin the whole store. There are more controls — accent colour, imagery,
                corners — waiting in the studio.
              </p>
            </div>
            <Field label="Theme">
              <OptionCards<SiteTheme>
                columns={4}
                value={draft.theme}
                onChange={(v) => patch({ theme: v })}
                options={THEME_CATALOG.map((t) => ({
                  value: t.value,
                  label: t.label,
                  description: t.description,
                  visual: (
                    <span className="flex items-center gap-1.5">
                      {t.swatch.map((color, i) => (
                        <span
                          key={i}
                          className="h-5 w-5 rounded-full border border-black/10"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                  ),
                }))}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type pairing" hint={FONT_PRESET_CATALOG.find((f) => f.value === draft.fontPreset)?.description}>
                <Select
                  value={draft.fontPreset}
                  onChange={(e) => patch({ fontPreset: e.target.value as FontPreset })}
                  options={FONT_PRESET_CATALOG.map((f) => ({ value: f.value, label: f.label }))}
                />
              </Field>
              <Field label="Default colour mode" hint="“System” follows each visitor’s own setting.">
                <Select
                  value={draft.colorMode.default}
                  onChange={(e) =>
                    patch({ colorMode: { ...draft.colorMode, default: e.target.value as ColorModeDefault } })
                  }
                  options={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                    { value: 'system', label: 'System' },
                  ]}
                />
              </Field>
            </div>
          </div>
        )}

        {/* 4 — Payments */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl">How will you take money?</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Pick what you have today — demo mode is a perfectly good answer while you build. Changing this later
                is one setting, not a rewrite.
              </p>
            </div>
            <OptionCards<PaymentProvider>
              columns={3}
              value={draft.checkout.provider}
              onChange={(v) => patch({ checkout: { ...draft.checkout, provider: v } })}
              options={PAYMENT_PROVIDER_CATALOG.map((p) => ({
                value: p.value,
                label: p.label,
                description: p.description,
                badge:
                  p.envVars.length === 0 ? undefined : missingFor(p.value).length === 0 ? (
                    <StatusChip tone="ok">Keys set</StatusChip>
                  ) : (
                    <StatusChip tone="warn">Key needed</StatusChip>
                  ),
              }))}
            />

            {missingFor(draft.checkout.provider).length > 0 && (
              <Callout tone="warn">
                You’ll need {missingFor(draft.checkout.provider).map((v) => <code key={v}>{v}</code>)} in{' '}
                <code>.env.local</code> before this can charge anyone. You can pick it now and add the key later —
                until then checkout explains that payment isn’t live.
              </Callout>
            )}

            {draft.checkout.provider === 'paymentLink' && (
              <Field label="Checkout link" hint="Where the Pay button sends buyers.">
                <TextInput
                  value={draft.checkout.paymentLinkUrl}
                  placeholder="https://buy.stripe.com/…"
                  onChange={(e) => patch({ checkout: { ...draft.checkout, paymentLinkUrl: e.target.value } })}
                />
              </Field>
            )}

            {draft.checkout.provider === 'invoice' && (
              <Field label="Payment instructions" hint="Shown to the buyer with their order reference.">
                <TextArea
                  rows={3}
                  value={draft.checkout.instructions}
                  onChange={(e) => patch({ checkout: { ...draft.checkout, instructions: e.target.value } })}
                />
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Base currency" hint="What you actually charge in.">
                <Select
                  value={draft.defaultCurrency}
                  onChange={(e) => patch({ defaultCurrency: e.target.value })}
                  options={draft.currencyCodes.map((code) => ({ value: code, label: code }))}
                />
              </Field>
              <Field label="Free shipping over" hint="Set 0 to always charge shipping.">
                <TextInput
                  type="number"
                  min={0}
                  value={draft.freeShippingThreshold}
                  onChange={(e) => patch({ freeShippingThreshold: Number(e.target.value) || 0 })}
                />
              </Field>
            </div>
          </div>
        )}

        {/* 5 — Assistant */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-xl">Should the store answer questions for you?</h2>
              <p className="mt-1 text-sm text-ink-muted">
                The chat widget answers from your own products, policies and FAQ. With an Anthropic API key it
                answers with Claude; without one it matches against your FAQ and hands off to you when it can’t
                help. It never sees orders or customer data.
              </p>
            </div>

            <Toggle
              checked={draft.features.liveChat}
              onChange={(v) => patch({ features: { ...draft.features, liveChat: v } })}
              label="Show the chat widget"
              description="A floating help button on every storefront page"
            />

            {draft.features.liveChat && (
              <>
                {config.meta.aiConfigured ? (
                  <Callout>
                    An Anthropic API key is set, so it will answer with Claude. Everything it says comes from your
                    catalogue and policies — keep those accurate and it stays accurate.
                  </Callout>
                ) : (
                  <Callout tone="warn">
                    No <code>ANTHROPIC_API_KEY</code> yet, so it will answer from your FAQ only. That works fine —
                    add a key whenever you want real conversation.
                  </Callout>
                )}
                <Field label="What should it be called?">
                  <TextInput
                    value={draft.ai.assistantName}
                    onChange={(e) => patch({ ai: { ...draft.ai, assistantName: e.target.value } })}
                    placeholder="Concierge"
                  />
                </Field>
                <Field
                  label="Anything it should know that isn’t on the site?"
                  hint="Optional. Sizing quirks, lead times, what you won’t ship."
                >
                  <TextArea
                    rows={3}
                    value={draft.ai.knowledge}
                    onChange={(e) => patch({ ai: { ...draft.ai, knowledge: e.target.value } })}
                    placeholder={'Runs one size small.\nMade to order: 5–7 days before dispatch.'}
                  />
                </Field>
              </>
            )}

            <Problems problems={problems} />

            {!config.meta.writable && (
              <Callout tone="warn">
                This deployment is read-only, so nothing can be saved from here. Run the studio locally with{' '}
                <code>npm run dev</code> to set the store up.
              </Callout>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setStep((i) => Math.max(0, i - 1))}
          disabled={step === 0}
          className="btn-ghost text-sm disabled:opacity-40"
        >
          <ArrowLeft size={15} /> Back
        </button>

        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-xs text-ink-muted hover:text-ink">
            Skip to the full studio
          </Link>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => setStep((i) => i + 1)} className="btn-primary px-6">
              Continue <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={saving || !config.meta.writable}
              className="btn-primary px-6"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              {saving ? 'Saving…' : 'Save and finish'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
