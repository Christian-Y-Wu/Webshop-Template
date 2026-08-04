'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import {
  AI_MODEL_CATALOG,
  ANALYTICS_PROVIDER_CATALOG,
  CARD_HOVER_CATALOG,
  CORNER_STYLE_CATALOG,
  CURRENCY_CATALOG,
  FEATURE_CATALOG,
  FONT_PRESET_CATALOG,
  HOME_SECTION_CATALOG,
  LANGUAGE_CATALOG,
  PAYMENT_METHODS,
  PAYMENT_PROVIDER_CATALOG,
  PLACEHOLDER_STYLE_CATALOG,
  PRESET_CATALOG,
  PRODUCT_ASPECT_CATALOG,
  STORE_TYPE_CATALOG,
  THEME_CATALOG,
  type AiConfig,
  type AiModel,
  type AnalyticsConfig,
  type AnalyticsProvider,
  type CardHover,
  type CheckoutConfig,
  type ColorModeDefault,
  type ConsentConfig,
  type CornerStyle,
  type FeatureFlags,
  type FontPreset,
  type HeroContent,
  type HomeSections,
  type ImageryConfig,
  type NewsletterContent,
  type PaymentProvider,
  type PlaceholderStyle,
  type ProductAspect,
  type SiteTheme,
  type StoreMode,
  type StoreSettings,
  type StoryContent,
} from '@/config/settings-schema';
import type { AnnouncementItem, DiscountCode } from '@/config/site';
import { useUI } from '@/components/providers/ui-provider';
import {
  AiAssist,
  Callout,
  Chips,
  Field,
  NumberInput,
  OptionCards,
  Problems,
  Section,
  Select,
  StatusChip,
  TextArea,
  TextInput,
  Toggle,
} from '@/components/admin/ui';
import { draftFromConfig, toSettings } from '@/components/admin/draft';
import type { AdminConfig, SaveResult } from '@/components/admin/use-admin-config';

/* ==========================================================================
   THE BIG FORM — every launch-relevant setting of the store on one page.

   It's long by design: one place to fill everything in beats hunting through
   twelve screens. What keeps it navigable is the toolbar at the top — jump
   links to every section, and a search box that hides everything you're not
   looking for. Ctrl/⌘+S saves from anywhere on the page.

   Writes store-settings.json through the admin API; `next dev` hot-reloads the
   storefront instantly, so keep a second tab open on "/" to preview.
   ========================================================================== */

/** Section index: drives the jump links and the search filter. */
const SECTION_INDEX: { id: string; title: string; keywords: string }[] = [
  { id: 'store-type', title: 'Store type', keywords: 'starter vertical fashion beauty food digital services preset kind' },
  { id: 'brand', title: 'Brand', keywords: 'name tagline description legal seo title identity' },
  { id: 'contact', title: 'Contact', keywords: 'email phone address support' },
  { id: 'mode', title: 'Store mode', keywords: 'single product catalogue catalog featured landing' },
  { id: 'design', title: 'Design', keywords: 'theme colour color font typography accent dark light mode' },
  { id: 'imagery', title: 'Imagery', keywords: 'photo photos image images placeholder art grain monogram aspect ratio hover corners rounded' },
  { id: 'announcements', title: 'Announcements', keywords: 'bar countdown offer message ticker' },
  { id: 'homepage', title: 'Homepage', keywords: 'hero sections layout compose preset headline cta' },
  { id: 'story', title: 'Founder story', keywords: 'about history timeline milestones quote founder' },
  { id: 'newsletter', title: 'Newsletter', keywords: 'email signup subscribe welcome offer' },
  { id: 'features', title: 'Features', keywords: 'wishlist compare reviews gift wrap chat popup sticky size guide urgency stock' },
  { id: 'payments', title: 'Payments & checkout', keywords: 'stripe paypal mollie payment link invoice bank transfer tax shipping express provider money charge' },
  { id: 'ai', title: 'AI assistant', keywords: 'chat bot claude anthropic assistant copy knowledge model' },
  { id: 'discounts', title: 'Discount codes', keywords: 'coupon promo percent free shipping voucher' },
  { id: 'localisation', title: 'Currencies & languages', keywords: 'currency language locale i18n translation base' },
  { id: 'social', title: 'Social profiles', keywords: 'instagram tiktok facebook youtube pinterest links' },
  { id: 'trust', title: 'Trust & badges', keywords: 'rating reviews count guarantee payment icons badges' },
  { id: 'analytics', title: 'Analytics & privacy', keywords: 'plausible ga4 google umami cookies consent gdpr tracking' },
  { id: 'seo', title: 'SEO & domain', keywords: 'url canonical sitemap opengraph language code domain' },
  { id: 'catalogue', title: 'Catalogue', keywords: 'products demo hide' },
];

const PAYMENT_LABELS: Record<string, string> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', paypal: 'PayPal',
  applepay: 'Apple Pay', googlepay: 'Google Pay', shoppay: 'Shop Pay', klarna: 'Klarna',
};

const FEATURE_GROUPS: { key: 'shopping' | 'urgency' | 'content'; title: string; description: string }[] = [
  { key: 'shopping', title: 'Shopping', description: 'How people browse and buy.' },
  { key: 'urgency', title: 'Conversion & urgency', description: 'Nudges. Effective, but only switch on the ones that are true for your store.' },
  { key: 'content', title: 'Site chrome', description: 'The furniture around the shop.' },
];


export function SettingsForm({
  config,
  onSave,
}: {
  config: AdminConfig;
  onSave: (settings: StoreSettings) => Promise<SaveResult>;
}) {
  const [s, setS] = useState(() => draftFromConfig(config));
  const [saving, setSaving] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const { toast } = useUI();

  // Snapshot of what's on disk, so the save bar can say whether there is
  // anything to save rather than always inviting a pointless write.
  const baseline = useRef(JSON.stringify(draftFromConfig(config)));
  const dirty = JSON.stringify(s) !== baseline.current;

  const set = <K extends keyof typeof s>(key: K, value: (typeof s)[K]) =>
    setS((prev) => ({ ...prev, [key]: value }));

  /** Sections matching the search box. Empty query = everything. */
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      SECTION_INDEX.filter((sec) => !q || `${sec.title} ${sec.keywords} ${sec.id}`.toLowerCase().includes(q)).map(
        (sec) => sec.id,
      ),
    );
  }, [query]);
  const shows = (id: string) => visible.has(id);

  const productOptions = useMemo(() => {
    const custom = config.customProducts.map((p) => ({ value: p.slug, label: `${p.title} (yours)` }));
    const demo = s.hideDemoCatalog
      ? []
      : config.demoProducts.map((p) => ({ value: p.slug, label: `${p.title} (demo)` }));
    return [...custom, ...demo];
  }, [config, s.hideDemoCatalog]);

  const activeAnalyticsProvider = ANALYTICS_PROVIDER_CATALOG.find(
    (p) => p.value === s.analytics.provider,
  );

  /* Payment status. The server tells us which env vars each provider is still
     missing, so the studio can say "key needed" before a customer finds out. */
  const missingFor = (provider: PaymentProvider) =>
    config.meta.paymentProviders?.find((p) => p.value === provider)?.missing ?? [];
  const activeProvider = PAYMENT_PROVIDER_CATALOG.find((p) => p.value === s.checkout.provider);
  const activePaymentReady =
    s.checkout.provider === 'paymentLink'
      ? Boolean(s.checkout.paymentLinkUrl.trim())
      : s.checkout.provider !== 'demo' && missingFor(s.checkout.provider).length === 0;

  const save = async () => {
    setSaving(true);
    setProblems([]);
    const result = await onSave(toSettings(s));
    setSaving(false);
    if (result.ok) {
      baseline.current = JSON.stringify(s);
      setSavedAt(Date.now());
      toast({ title: 'Settings saved', description: 'The storefront reloads with your changes.', variant: 'success' });
    } else {
      setProblems(result.problems);
    }
  };

  // ⌘/Ctrl+S saves from anywhere on the page — this form is long enough that
  // scrolling back to the save bar is a real annoyance.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Warn before losing an unsaved draft to a stray tab close.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  const toggleIn = (list: string[], value: string) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  /**
   * Overlay a settings patch on the current draft. A patch only touches the
   * keys it names — brand, contact, commerce, currencies and products always
   * survive — and nested groups (hero, sections, features…) are merged, not
   * replaced. Powers both the homepage presets and the store-type starters.
   * Nothing is written until the user hits Save.
   */
  const applyPatch = (patch: Partial<StoreSettings>) => {
    setS((prev) => ({
      ...prev,
      ...(patch.tagline !== undefined ? { tagline: patch.tagline } : {}),
      ...(patch.storeMode !== undefined ? { storeMode: patch.storeMode } : {}),
      ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
      ...(patch.fontPreset !== undefined ? { fontPreset: patch.fontPreset } : {}),
      ...(patch.accentColor !== undefined ? { accentColor: patch.accentColor ?? null } : {}),
      hero: { ...prev.hero, ...patch.hero },
      newsletter: { ...prev.newsletter, ...patch.newsletter },
      announcements: patch.announcements ? patch.announcements.map((a) => ({ ...a })) : prev.announcements,
      homeSections: { ...prev.homeSections, ...patch.homeSections },
      features: { ...prev.features, ...patch.features },
      trust: { ...prev.trust, ...patch.trust },
      imagery: { ...prev.imagery, ...patch.imagery },
      checkout: { ...prev.checkout, ...patch.checkout },
      ai: { ...prev.ai, ...patch.ai },
    }));
  };

  const applyPreset = (key: (typeof PRESET_CATALOG)[number]['key']) => {
    const preset = PRESET_CATALOG.find((p) => p.key === key);
    if (!preset) return;
    applyPatch(preset.settings);
    toast({
      title: `“${preset.label}” applied`,
      description: 'Adjust anything below, then Save to publish it.',
    });
  };

  /**
   * Apply a whole store-type starter: design, mode, homepage layout, feature
   * mix and vertical-appropriate starter copy in one click. Meant as the first
   * step of setup — everything below stays editable, nothing saves until Save.
   */
  const applyStoreType = (key: (typeof STORE_TYPE_CATALOG)[number]['key']) => {
    const type = STORE_TYPE_CATALOG.find((t) => t.key === key);
    if (!type) return;
    applyPatch(type.settings);
    toast({
      title: `${type.icon} ${type.label} starter applied`,
      description: 'Design, layout and starter copy set — fine-tune anything below, then Save.',
    });
  };

  return (
    <div className="space-y-6 pb-28">
      {/* Toolbar: find a setting, or jump straight to a section. */}
      <div className="sticky top-0 z-20 -mx-1 rounded-card border border-line bg-canvas/95 px-4 py-3 backdrop-blur">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a setting — try “paypal”, “dark mode”, “chat”…"
            aria-label="Search settings"
            className="input py-2.5 pl-9 text-sm"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SECTION_INDEX.filter((sec) => shows(sec.id)).map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="rounded-pill border border-line px-2.5 py-1 text-[11px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
            >
              {sec.title}
            </a>
          ))}
          {visible.size === 0 && (
            <p className="text-xs text-ink-muted">
              Nothing matches “{query}”. Products live on the Products page; API keys live in .env.local.
            </p>
          )}
        </div>
      </div>

      {/* Store type — the first decision: what kind of shop is this? */}
      {shows('store-type') && (
      <Section
        id="store-type"
        title="Store type"
        description="Start here. Pick the kind of store you’re building and the studio sets a matching design, homepage layout, feature mix and starter copy in one click. It’s a starting point, not a lock-in — everything below stays editable, and your brand, contact details, products and discounts are never touched."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STORE_TYPE_CATALOG.map((type) => (
            <button
              key={type.key}
              type="button"
              onClick={() => applyStoreType(type.key)}
              className="flex flex-col rounded-card border border-line bg-surface p-4 text-left transition-colors hover:border-ink/40"
            >
              <span className="text-2xl" aria-hidden>{type.icon}</span>
              <span className="mt-2 block text-sm font-semibold text-ink">{type.label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-ink-muted">{type.description}</span>
            </button>
          ))}
        </div>
      </Section>
      )}

      {/* Brand */}
      {shows('brand') && (
      <Section id="brand" title="Brand & identity" description="Who the store is. Name and tagline appear in the header, footer, SEO titles and social shares.">
        {config.meta.aiConfigured && s.ai.copyAssist && (
          <AiAssist
            task="brand"
            label="Draft my tagline and description"
            briefPlaceholder="e.g. Small-batch ceramics made in Lisbon. Wheel-thrown, mostly tableware, sold to people who cook a lot."
            onApply={(fields) =>
              setS((prev) => ({
                ...prev,
                tagline: fields.tagline ?? prev.tagline,
                description: fields.description ?? prev.description,
              }))
            }
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Store name">
            <TextInput value={s.name} onChange={(e) => set('name', e.target.value)} placeholder="Your store's name" />
          </Field>
          <Field label="Legal name" hint="Shown in the footer and structured data.">
            <TextInput value={s.legalName} onChange={(e) => set('legalName', e.target.value)} placeholder="e.g. Aura Studio Ltd." />
          </Field>
        </div>
        <Field label="Tagline" hint="One line under the brand — also the default SEO title suffix.">
          <TextInput
            value={s.tagline}
            onChange={(e) => set('tagline', e.target.value)}
            placeholder="What you sell, in one honest line"
          />
        </Field>
        <Field label="Store description" hint="Used as the default meta description for search engines and social cards. Two sentences is plenty.">
          <TextArea
            value={s.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="What you sell, who it's for, and what makes it worth buying."
          />
        </Field>
      </Section>
      )}

      {/* Contact */}
      {shows('contact') && (
      <Section id="contact" title="Contact" description="Shown in the footer, contact page and structured data — and it's where the assistant sends anyone it can't help.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Support email">
            <TextInput type="email" value={s.email} onChange={(e) => set('email', e.target.value)} placeholder="hello@your-store.com" />
          </Field>
          <Field label="Phone" hint="Optional. Leave empty to hide it everywhere.">
            <TextInput value={s.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+1 (555) 000-0000" />
          </Field>
        </div>
        <Field label="Address" hint="Optional. Required by law in some markets for a business selling online.">
          <TextInput value={s.address} onChange={(e) => set('address', e.target.value)} placeholder="Street, city, country" />
        </Field>
      </Section>
      )}

      {/* Store mode */}
      {shows('mode') && (
      <Section id="mode" title="Store mode" description="The most important switch in the template. Start focused on one product; flip to a full catalogue when your range grows — every page adapts automatically.">
        <OptionCards<StoreMode>
          value={s.storeMode}
          onChange={(v) => set('storeMode', v)}
          options={[
            {
              value: 'single',
              label: 'Single product',
              description: 'The homepage becomes a conversion-first landing page for one hero product. Navigation collapses to the essentials.',
            },
            {
              value: 'catalog',
              label: 'Full catalogue',
              description: 'Mega-menu, collections, category grids, featured rails and search — the complete storefront.',
            },
          ]}
        />
        <Field label="Featured product" hint="The product the homepage revolves around in single mode (and the hero product elsewhere).">
          <Select
            value={s.featuredProductSlug}
            onChange={(e) => set('featuredProductSlug', e.target.value)}
            options={productOptions}
          />
        </Field>
      </Section>
      )}

      {/* Design */}
      {shows('design') && (
      <Section id="design" title="Design" description="Theme, typography, brand colour and light/dark behaviour — a whole re-skin without touching code. Combine any theme, font pairing and accent for hundreds of distinct looks.">
        <Field label="Theme preset" hint="Each preset restyles the canvas, surfaces, text and accent across the whole store.">
          <OptionCards<SiteTheme>
            columns={4}
            value={s.theme}
            onChange={(v) => set('theme', v)}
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
          <Field label="Font pairing" hint={FONT_PRESET_CATALOG.find((f) => f.value === s.fontPreset)?.description}>
            <Select
              value={s.fontPreset}
              onChange={(e) => set('fontPreset', e.target.value as FontPreset)}
              options={FONT_PRESET_CATALOG.map((f) => ({ value: f.value, label: f.label }))}
            />
          </Field>
          <Field label="Accent colour" hint="Leave unset to keep the preset's accent.">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={s.accentColor ?? '#b2583f'}
                onChange={(e) => set('accentColor', e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
                aria-label="Accent colour"
              />
              <TextInput
                value={s.accentColor ?? ''}
                placeholder="Preset accent"
                onChange={(e) => set('accentColor', e.target.value || null)}
              />
              {s.accentColor && (
                <button type="button" onClick={() => set('accentColor', null)} className="btn-ghost shrink-0 text-xs">
                  Reset
                </button>
              )}
            </div>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default colour mode" hint="'System' follows each visitor's OS preference.">
            <Select
              value={s.colorMode.default}
              onChange={(e) => set('colorMode', { ...s.colorMode, default: e.target.value as ColorModeDefault })}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
            />
          </Field>
          <div className="self-end">
            <Toggle
              checked={s.colorMode.showToggle}
              onChange={(v) => set('colorMode', { ...s.colorMode, showToggle: v })}
              label="Show light/dark toggle"
              description="Sun/moon button in the header"
            />
          </div>
        </div>
        <Field label="Corner style" hint="Applies to cards, images, buttons and dialogs across the store.">
          <OptionCards<CornerStyle>
            columns={3}
            value={s.imagery.corners}
            onChange={(v) => set('imagery', { ...s.imagery, corners: v })}
            options={CORNER_STYLE_CATALOG.map((c) => ({
              value: c.value,
              label: c.label,
              visual: (
                <span
                  className="block h-8 w-14 border border-line bg-surface-muted"
                  style={{ borderRadius: c.radius }}
                />
              ),
            }))}
          />
        </Field>
      </Section>
      )}

      {/* Imagery */}
      {shows('imagery') && (
      <Section
        id="imagery"
        title="Imagery"
        description="The template ships no stock photography — every image without a photo is generated art, so a fresh store looks finished instead of broken. This is how that art looks, and how real photos get framed once you add them."
      >
        <Field
          label="Placeholder style"
          hint="Used anywhere a product or section has no photo yet. Deterministic: the same product always gets the same art."
        >
          <OptionCards<PlaceholderStyle>
            columns={3}
            value={s.imagery.placeholderStyle}
            onChange={(v) => set('imagery', { ...s.imagery, placeholderStyle: v })}
            options={PLACEHOLDER_STYLE_CATALOG.map((p) => ({
              value: p.value,
              label: p.label,
              description: p.description,
            }))}
          />
        </Field>
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            checked={s.imagery.monogram}
            onChange={(v) => set('imagery', { ...s.imagery, monogram: v })}
            label="Brand monogram"
            description="Watermark your initials into generated art"
          />
          <Toggle
            checked={s.imagery.grain}
            onChange={(v) => set('imagery', { ...s.imagery, grain: v })}
            label="Film grain"
            description="Fine texture so gradients don’t read as flat CSS"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product image shape" hint="The frame every product card uses. Portrait suits clothing, square suits objects.">
            <Select
              value={s.imagery.productAspect}
              onChange={(e) => set('imagery', { ...s.imagery, productAspect: e.target.value as ProductAspect })}
              options={PRODUCT_ASPECT_CATALOG.map((a) => ({ value: a.value, label: a.label }))}
            />
          </Field>
          <Field
            label="Card hover"
            hint={CARD_HOVER_CATALOG.find((h) => h.value === s.imagery.hoverEffect)?.description}
          >
            <Select
              value={s.imagery.hoverEffect}
              onChange={(e) => set('imagery', { ...s.imagery, hoverEffect: e.target.value as CardHover })}
              options={CARD_HOVER_CATALOG.map((h) => ({ value: h.value, label: h.label }))}
            />
          </Field>
        </div>
        <Callout>
          Got real photos? Add them per product on the <strong>Products</strong> page — paste an image URL and
          remember to allow its host in <code>next.config.mjs</code>. Products with photos ignore these settings;
          products without them stay consistent with the rest of the store.
        </Callout>
      </Section>
      )}

      {/* Announcements */}
      {shows('announcements') && (
      <Section
        id="announcements"
        title="Announcements & countdown"
        description="Rotating messages in the bar above the header, and the promotional countdown used on the homepage."
        badge={
          s.features.announcementBar ? undefined : <StatusChip tone="warn">Bar switched off</StatusChip>
        }
      >
        <div className="space-y-2">
          {s.announcements.map((a, i) => (
            <div key={i} className="flex gap-2">
              <TextInput
                value={a.text}
                placeholder="e.g. Free shipping over $75 — worldwide"
                onChange={(e) => {
                  const next = [...s.announcements];
                  next[i] = { ...next[i], text: e.target.value };
                  set('announcements', next);
                }}
              />
              <TextInput
                value={a.href ?? ''}
                placeholder="/link (optional)"
                className="max-w-[180px]"
                onChange={(e) => {
                  const next = [...s.announcements];
                  next[i] = { ...next[i], href: e.target.value || undefined };
                  set('announcements', next);
                }}
              />
              <button
                type="button"
                aria-label="Remove announcement"
                className="btn-ghost shrink-0 px-2.5 text-ink-muted hover:text-sale"
                onClick={() => set('announcements', s.announcements.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => set('announcements', [...s.announcements, { text: '' } as AnnouncementItem])}
          >
            <Plus size={15} /> Add announcement
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Countdown ends" hint="Drives the launch-offer timer.">
            <TextInput
              type="datetime-local"
              value={s.countdownTo.slice(0, 16)}
              onChange={(e) => set('countdownTo', e.target.value ? `${e.target.value}:59` : s.countdownTo)}
            />
          </Field>
          <Field label="Countdown label">
            <TextInput value={s.countdownLabel} onChange={(e) => set('countdownLabel', e.target.value)} placeholder="Launch offer ends in" />
          </Field>
        </div>
      </Section>
      )}

      {/* Homepage composer */}
      {shows('homepage') && (
      <Section id="homepage" title="Homepage" description="Compose the homepage: switch sections on or off and edit the hero copy. The page recomposes without gaps — no code, no layout surgery.">
        <Field
          label="Start from a preset"
          hint="A shortcut, not a lock-in: this only flips the section and feature switches below, then you fine-tune. Your brand, colours, copy and products are untouched."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {PRESET_CATALOG.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyPreset(preset.key)}
                className="rounded-card border border-line bg-surface p-4 text-left transition-colors hover:border-ink/40"
              >
                <span className="block text-sm font-semibold text-ink">{preset.label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                  {preset.description}
                </span>
              </button>
            ))}
          </div>
        </Field>
        <Field label="Sections" hint={`Sections marked “catalogue” only appear in catalogue mode; the rest apply to both modes. Current mode: ${s.storeMode === 'single' ? 'single product' : 'catalogue'}.`}>
          <div className="grid gap-2 sm:grid-cols-2">
            {HOME_SECTION_CATALOG.map((section) => (
              <Toggle
                key={section.key}
                checked={s.homeSections[section.key] ?? false}
                onChange={(v) => set('homeSections', { ...s.homeSections, [section.key]: v })}
                label={section.modes.includes('single') ? section.label : `${section.label} (catalogue)`}
                description={section.description}
              />
            ))}
          </div>
        </Field>
        <div className="border-t border-line pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">Hero (catalogue mode)</p>
            {config.meta.aiConfigured && s.ai.copyAssist && (
              <AiAssist
                task="hero"
                label="Draft my hero"
                briefPlaceholder="e.g. We sell hand-thrown stoneware mugs. The pitch is that they're made one at a time and they last."
                onApply={(fields) =>
                  setS((prev) => ({
                    ...prev,
                    hero: {
                      ...prev.hero,
                      eyebrow: fields.eyebrow ?? prev.hero.eyebrow,
                      heading: fields.heading ?? prev.hero.heading,
                      subheading: fields.subheading ?? prev.hero.subheading,
                      primaryCtaLabel: fields.primaryCtaLabel ?? prev.hero.primaryCtaLabel,
                      secondaryCtaLabel: fields.secondaryCtaLabel ?? prev.hero.secondaryCtaLabel,
                    },
                  }))
                }
              />
            )}
          </div>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Eyebrow" hint="Small uppercase line above the headline.">
                <TextInput value={s.hero.eyebrow} onChange={(e) => set('hero', { ...s.hero, eyebrow: e.target.value })} placeholder="New season" />
              </Field>
              <Field label="Headline">
                <TextInput value={s.hero.heading} onChange={(e) => set('hero', { ...s.hero, heading: e.target.value })} placeholder="The one thing your shopper should know" />
              </Field>
            </div>
            <Field label="Subheading">
              <TextArea rows={2} value={s.hero.subheading} onChange={(e) => set('hero', { ...s.hero, subheading: e.target.value })} placeholder="One sentence of proof — materials, making, guarantee." />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Primary button label">
                <TextInput value={s.hero.primaryCtaLabel} onChange={(e) => set('hero', { ...s.hero, primaryCtaLabel: e.target.value })} placeholder="Shop new in" />
              </Field>
              <Field label="Primary button link">
                <TextInput value={s.hero.primaryCtaHref} onChange={(e) => set('hero', { ...s.hero, primaryCtaHref: e.target.value })} placeholder="/collections/all" />
              </Field>
              <Field label="Secondary button label" hint="Leave empty to show only one button.">
                <TextInput value={s.hero.secondaryCtaLabel} onChange={(e) => set('hero', { ...s.hero, secondaryCtaLabel: e.target.value })} placeholder="Best sellers" />
              </Field>
              <Field label="Secondary button link">
                <TextInput value={s.hero.secondaryCtaHref} onChange={(e) => set('hero', { ...s.hero, secondaryCtaHref: e.target.value })} placeholder="/collections/best-sellers" />
              </Field>
            </div>
          </div>
        </div>
      </Section>
      )}

      {/* Founder story */}
      {shows('story') && (
      <Section id="story" title="Founder story & history" description="An optional homepage section with your founder, origin story and company timeline. Enable it under Homepage → Sections; edit every word here.">
        {config.meta.aiConfigured && s.ai.copyAssist && (
          <AiAssist
            task="story"
            label="Draft my story"
            briefPlaceholder="e.g. Started in 2021 in a shared studio after I couldn't find a mug I actually liked. Still make everything myself."
            onApply={(fields) =>
              setS((prev) => ({
                ...prev,
                story: {
                  ...prev.story,
                  title: fields.title ?? prev.story.title,
                  text: fields.text ?? prev.story.text,
                  quote: fields.quote ?? prev.story.quote,
                },
              }))
            }
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Eyebrow">
            <TextInput value={s.story.eyebrow} onChange={(e) => set('story', { ...s.story, eyebrow: e.target.value })} placeholder="Our story" />
          </Field>
          <Field label="Title">
            <TextInput value={s.story.title} onChange={(e) => set('story', { ...s.story, title: e.target.value })} placeholder="Why this shop exists" />
          </Field>
        </div>
        <Field label="Story" hint="Blank lines split the text into paragraphs.">
          <TextArea rows={5} value={s.story.text} onChange={(e) => set('story', { ...s.story, text: e.target.value })} placeholder="How it started, and what you refuse to compromise on." />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Founder name">
            <TextInput value={s.story.founderName} onChange={(e) => set('story', { ...s.story, founderName: e.target.value })} placeholder="Your name" />
          </Field>
          <Field label="Founder role">
            <TextInput value={s.story.founderRole} onChange={(e) => set('story', { ...s.story, founderRole: e.target.value })} placeholder="Founder & maker" />
          </Field>
        </div>
        <Field label="Pull quote" hint="Shown over the founder portrait — skip the quotation marks, they’re added automatically.">
          <TextInput value={s.story.quote} onChange={(e) => set('story', { ...s.story, quote: e.target.value })} placeholder="Something you'd actually say out loud" />
        </Field>
        <Field label="Timeline milestones">
          <div className="space-y-2">
            {s.story.milestones.map((m, i) => (
              <div key={i} className="grid grid-cols-[80px_1fr_auto] items-start gap-2">
                <TextInput
                  value={m.year}
                  placeholder="Year"
                  onChange={(e) => {
                    const next = s.story.milestones.map((x) => ({ ...x }));
                    next[i].year = e.target.value;
                    set('story', { ...s.story, milestones: next });
                  }}
                />
                <div className="space-y-2">
                  <TextInput
                    value={m.title}
                    placeholder="Milestone title"
                    onChange={(e) => {
                      const next = s.story.milestones.map((x) => ({ ...x }));
                      next[i].title = e.target.value;
                      set('story', { ...s.story, milestones: next });
                    }}
                  />
                  <TextInput
                    value={m.text}
                    placeholder="One-line description"
                    onChange={(e) => {
                      const next = s.story.milestones.map((x) => ({ ...x }));
                      next[i].text = e.target.value;
                      set('story', { ...s.story, milestones: next });
                    }}
                  />
                </div>
                <button
                  type="button"
                  aria-label="Remove milestone"
                  className="btn-ghost shrink-0 px-2.5 text-ink-muted hover:text-sale"
                  onClick={() => set('story', { ...s.story, milestones: s.story.milestones.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-ghost text-sm"
              onClick={() => set('story', { ...s.story, milestones: [...s.story.milestones, { year: '', title: '', text: '' }] })}
            >
              <Plus size={15} /> Add milestone
            </button>
          </div>
        </Field>
      </Section>
      )}

      {/* Newsletter band */}
      {shows('newsletter') && (
      <Section id="newsletter" title="Newsletter band" description="The email sign-up at the end of the homepage. Toggle it under Homepage → Sections; the popup version is a separate switch under Features.">
        {config.meta.aiConfigured && s.ai.copyAssist && (
          <AiAssist
            task="newsletter"
            label="Draft my sign-up copy"
            briefPlaceholder="e.g. I send one email a month with new pieces and studio notes. No spam, no daily discounts."
            onApply={(fields) =>
              setS((prev) => ({
                ...prev,
                newsletter: {
                  ...prev.newsletter,
                  heading: fields.heading ?? prev.newsletter.heading,
                  text: fields.text ?? prev.newsletter.text,
                },
              }))
            }
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Eyebrow">
            <TextInput value={s.newsletter.eyebrow} onChange={(e) => set('newsletter', { ...s.newsletter, eyebrow: e.target.value })} placeholder="Stay in the loop" />
          </Field>
          <Field label="Heading">
            <TextInput value={s.newsletter.heading} onChange={(e) => set('newsletter', { ...s.newsletter, heading: e.target.value })} placeholder="Get 10% off your first order" />
          </Field>
        </div>
        <Field label="Text">
          <TextArea rows={2} value={s.newsletter.text} onChange={(e) => set('newsletter', { ...s.newsletter, text: e.target.value })} placeholder="What subscribers actually get, and how often." />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Button label">
            <TextInput value={s.newsletter.buttonLabel} onChange={(e) => set('newsletter', { ...s.newsletter, buttonLabel: e.target.value })} placeholder="Subscribe" />
          </Field>
          <Field label="Success message" hint="Mention the welcome code if you keep one in Discount codes.">
            <TextInput value={s.newsletter.successText} onChange={(e) => set('newsletter', { ...s.newsletter, successText: e.target.value })} placeholder="You’re in! Your code WELCOME10 is on its way." />
          </Field>
        </div>
      </Section>
      )}

      {/* Features */}
      {shows('features') && (
      <Section id="features" title="Features" description="Everything the storefront can do, as switches. Nothing here needs code — and anything you switch off stops rendering entirely rather than hiding behind CSS.">
        {FEATURE_GROUPS.map((group) => (
          <div key={group.key}>
            <p className="text-sm font-medium text-ink">{group.title}</p>
            <p className="mb-2.5 text-xs text-ink-muted">{group.description}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {FEATURE_CATALOG.filter((f) => f.group === group.key).map((feature) => (
                <Toggle
                  key={feature.key}
                  checked={s.features[feature.key] ?? false}
                  onChange={(v) => set('features', { ...s.features, [feature.key]: v } as FeatureFlags)}
                  label={feature.label}
                  description={feature.description}
                />
              ))}
            </div>
          </div>
        ))}
        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <Field label="Free-shipping threshold" hint="In the base currency. Drives the progress bar and the shipping charged at checkout.">
            <NumberInput min={0} value={s.freeShippingThreshold} onChange={(v) => set('freeShippingThreshold', v === '' ? 0 : v)} />
          </Field>
          <Field label="Gift-wrap price">
            <NumberInput min={0} value={s.giftWrapPrice} onChange={(v) => set('giftWrapPrice', v === '' ? 0 : v)} />
          </Field>
        </div>
      </Section>
      )}

      {/* Payments & checkout */}
      {shows('payments') && (
      <Section
        id="payments"
        title="Payments & checkout"
        description="How the store takes money. Switching provider is this one setting — the checkout, the cart and the order emails all follow it. Every provider charges in your base currency and re-checks the total server-side."
        badge={
          activePaymentReady ? (
            <StatusChip tone="ok">Ready to charge</StatusChip>
          ) : (
            <StatusChip tone="warn">{s.checkout.provider === 'demo' ? 'Demo mode' : 'Needs setup'}</StatusChip>
          )
        }
      >
        <Field label="Payment provider">
          <OptionCards<PaymentProvider>
            columns={3}
            value={s.checkout.provider}
            onChange={(v) => set('checkout', { ...s.checkout, provider: v })}
            options={PAYMENT_PROVIDER_CATALOG.map((p) => {
              const missing = missingFor(p.value);
              return {
                value: p.value,
                label: p.label,
                description: p.description,
                badge:
                  p.envVars.length === 0 ? undefined : missing.length === 0 ? (
                    <StatusChip tone="ok">Keys set</StatusChip>
                  ) : (
                    <StatusChip tone="warn">Key needed</StatusChip>
                  ),
              };
            })}
          />
        </Field>

        {activeProvider && activeProvider.envVars.length > 0 && (
          <Callout tone={missingFor(s.checkout.provider).length ? 'warn' : 'info'}>
            {missingFor(s.checkout.provider).length ? (
              <>
                Add{' '}
                {missingFor(s.checkout.provider).map((name, i) => (
                  <span key={name}>
                    {i > 0 && ' and '}
                    <code>{name}</code>
                  </span>
                ))}{' '}
                to <code>.env.local</code> and restart the dev server.{' '}
                {activeProvider.setupUrl && (
                  <a href={activeProvider.setupUrl} target="_blank" rel="noreferrer">
                    Get your keys →
                  </a>
                )}
              </>
            ) : (
              <>
                {activeProvider.label} is configured. Test with the provider’s sandbox keys before you point a real
                account at a live store.
              </>
            )}
          </Callout>
        )}

        {s.checkout.provider === 'paymentLink' && (
          <Field
            label="Checkout link"
            hint="Where the Pay button sends buyers. Totals can’t be passed to an external link, so this suits a single product or a fixed-price offer."
          >
            <TextInput
              value={s.checkout.paymentLinkUrl}
              placeholder="https://buy.stripe.com/…"
              onChange={(e) => set('checkout', { ...s.checkout, paymentLinkUrl: e.target.value })}
            />
          </Field>
        )}

        {s.checkout.provider === 'invoice' && (
          <>
            <Field
              label="Payment instructions"
              hint="Shown to the buyer the moment they order, alongside their reference number."
            >
              <TextArea
                rows={3}
                value={s.checkout.instructions}
                onChange={(e) => set('checkout', { ...s.checkout, instructions: e.target.value })}
                placeholder="Transfer the total to IBAN …, quoting your order number. We ship as soon as it lands."
              />
            </Field>
            <Callout tone={config.meta.notificationsConfigured ? 'info' : 'warn'}>
              {config.meta.notificationsConfigured
                ? `Orders are delivered to your ${config.meta.notificationChannels.join(' and ')} channel.`
                : 'Nothing is configured to receive orders yet — set RESEND_API_KEY or NOTIFY_WEBHOOK_URL, or every order will only be logged to the server console.'}
            </Callout>
          </>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Flat shipping rate" hint={`Charged below the free-shipping threshold (${s.freeShippingThreshold}).`}>
            <NumberInput
              min={0}
              step={0.05}
              value={s.checkout.shippingFlatRate}
              onChange={(v) => set('checkout', { ...s.checkout, shippingFlatRate: v === '' ? 0 : v })}
            />
          </Field>
          <Field label="Estimated tax %" hint="Shown in the order summary. Set 0 to hide the line — your provider or accountant may handle tax instead.">
            <NumberInput
              min={0}
              max={100}
              step={0.5}
              value={s.checkout.taxRatePercent}
              onChange={(v) => set('checkout', { ...s.checkout, taxRatePercent: v === '' ? 0 : v })}
            />
          </Field>
        </div>
        <Toggle
          checked={s.checkout.expressCheckout}
          onChange={(v) => set('checkout', { ...s.checkout, expressCheckout: v })}
          label="Express checkout buttons"
          description="The Apple Pay / Google Pay / Shop Pay row above the form"
        />
      </Section>
      )}

      {/* AI assistant */}
      {shows('ai') && (
      <Section
        id="ai"
        title="AI assistant"
        description="A chat widget that answers shoppers from your own catalogue, policies and FAQ. With an Anthropic API key it answers with Claude; without one it still works, matching questions against your FAQ. It never sees orders or customer data, and it’s told to hand off rather than guess."
        badge={
          !s.features.liveChat ? (
            <StatusChip tone="warn">Widget switched off</StatusChip>
          ) : config.meta.aiConfigured && s.ai.enabled ? (
            <StatusChip tone="ok">Answering with Claude</StatusChip>
          ) : (
            <StatusChip tone="warn">FAQ answers only</StatusChip>
          )
        }
      >
        {!config.meta.aiConfigured && (
          <Callout>
            Add <code>ANTHROPIC_API_KEY</code> to <code>.env.local</code> to switch on real answers and the
            “write this for me” buttons.{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
              Get a key →
            </a>{' '}
            Until then the widget answers from your FAQ, which costs nothing and never fabricates.
          </Callout>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle
            checked={s.ai.enabled}
            onChange={(v) => set('ai', { ...s.ai, enabled: v })}
            label="Answer with Claude"
            description="Off = FAQ matching only, even with a key set"
          />
          <Toggle
            checked={s.ai.copyAssist}
            onChange={(v) => set('ai', { ...s.ai, copyAssist: v })}
            label="Copy assist in this studio"
            description="The “write this for me” buttons on copy fields"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assistant name" hint="Shown in the chat header — “Concierge”, “Studio help”, a person’s name.">
            <TextInput value={s.ai.assistantName} onChange={(e) => set('ai', { ...s.ai, assistantName: e.target.value })} placeholder="Concierge" />
          </Field>
          <Field label="Model" hint={AI_MODEL_CATALOG.find((m) => m.value === s.ai.model)?.description}>
            <Select
              value={s.ai.model}
              onChange={(e) => set('ai', { ...s.ai, model: e.target.value as AiModel })}
              options={AI_MODEL_CATALOG.map((m) => ({ value: m.value, label: m.label }))}
            />
          </Field>
        </div>

        <Field label="Opening message" hint="The first thing a shopper reads when they open the chat.">
          <TextArea
            rows={2}
            value={s.ai.greeting}
            onChange={(e) => set('ai', { ...s.ai, greeting: e.target.value })}
            placeholder="Hi 👋 Ask me about sizing, shipping or which piece to pick."
          />
        </Field>

        <Field label="Suggested questions" hint="Up to six one-tap chips under the greeting. Pick what people actually ask.">
          <div className="space-y-2">
            {s.ai.suggestions.map((suggestion, i) => (
              <div key={i} className="flex gap-2">
                <TextInput
                  value={suggestion}
                  placeholder="e.g. How long does delivery take?"
                  onChange={(e) => {
                    const next = [...s.ai.suggestions];
                    next[i] = e.target.value;
                    set('ai', { ...s.ai, suggestions: next });
                  }}
                />
                <button
                  type="button"
                  aria-label="Remove suggestion"
                  className="btn-ghost shrink-0 px-2.5 text-ink-muted hover:text-sale"
                  onClick={() => set('ai', { ...s.ai, suggestions: s.ai.suggestions.filter((_, j) => j !== i) })}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {s.ai.suggestions.length < 6 && (
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() => set('ai', { ...s.ai, suggestions: [...s.ai.suggestions, ''] })}
              >
                <Plus size={15} /> Add suggestion
              </button>
            )}
          </div>
        </Field>

        <Field
          label="What else should it know?"
          hint="Your products, prices, policies and FAQ are already given to it. Add only what isn’t written down anywhere: sizing quirks, lead times, what you won’t ship, how you answer the awkward question."
        >
          <TextArea
            rows={5}
            value={s.ai.knowledge}
            onChange={(e) => set('ai', { ...s.ai, knowledge: e.target.value })}
            placeholder={'Runs one size small — suggest sizing up for anyone between sizes.\nMade to order: 5–7 working days before dispatch.\nWe don’t ship outside the EU yet.'}
          />
        </Field>

        <Field label="Hand-off email" hint="Where it points people it can’t help. Leave empty to use your support email.">
          <TextInput
            type="email"
            value={s.ai.handoffEmail}
            placeholder={s.email || 'hello@your-store.com'}
            onChange={(e) => set('ai', { ...s.ai, handoffEmail: e.target.value })}
          />
        </Field>
      </Section>
      )}

      {/* Discounts */}
      {shows('discounts') && (
      <Section id="discounts" title="Discount codes" description="Redeemable in the cart and re-validated server-side at checkout — tampered requests can't invent a discount.">
        <div className="space-y-2">
          {s.discountCodes.map((d, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.4fr_auto_auto_auto] items-center gap-2">
              <TextInput
                value={d.code}
                placeholder="CODE"
                onChange={(e) => {
                  const next = [...s.discountCodes];
                  next[i] = { ...next[i], code: e.target.value.toUpperCase() };
                  set('discountCodes', next);
                }}
              />
              <TextInput
                value={d.description}
                placeholder="Shown to the customer"
                onChange={(e) => {
                  const next = [...s.discountCodes];
                  next[i] = { ...next[i], description: e.target.value };
                  set('discountCodes', next);
                }}
              />
              <Select
                value={d.kind}
                className="w-36"
                onChange={(e) => {
                  const next = [...s.discountCodes];
                  next[i] = { ...next[i], kind: e.target.value as DiscountCode['kind'] };
                  set('discountCodes', next);
                }}
                options={[
                  { value: 'percent', label: '% off' },
                  { value: 'freeShipping', label: 'Free shipping' },
                ]}
              />
              {d.kind === 'percent' ? (
                <NumberInput
                  min={1}
                  max={100}
                  className="w-20"
                  value={d.value ?? ''}
                  onChange={(v) => {
                    const next = [...s.discountCodes];
                    next[i] = { ...next[i], value: v === '' ? undefined : v };
                    set('discountCodes', next);
                  }}
                />
              ) : (
                <span className="w-20" />
              )}
              <button
                type="button"
                aria-label="Remove discount"
                className="btn-ghost shrink-0 px-2.5 text-ink-muted hover:text-sale"
                onClick={() => set('discountCodes', s.discountCodes.filter((_, j) => j !== i))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => set('discountCodes', [...s.discountCodes, { code: '', description: '', kind: 'percent', value: 10 }])}
          >
            <Plus size={15} /> Add discount code
          </button>
        </div>
      </Section>
      )}

      {/* Localisation */}
      {shows('localisation') && (
      <Section id="localisation" title="Currencies & languages" description="What the switcher in the header offers. Display currencies are illustrative — real charges always use the base currency.">
        <Field label="Enabled currencies">
          <Chips
            options={CURRENCY_CATALOG.map((c) => ({ value: c.code, label: `${c.flag} ${c.code}` }))}
            selected={s.currencyCodes}
            onToggle={(code) => set('currencyCodes', toggleIn(s.currencyCodes, code))}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Base currency" hint="Prices in your product data are in this currency, and it's what your payment provider charges in.">
            <Select
              value={s.defaultCurrency}
              onChange={(e) => set('defaultCurrency', e.target.value)}
              options={s.currencyCodes.map((code) => ({ value: code, label: code }))}
            />
          </Field>
          <Field label="Default language">
            <Select
              value={s.defaultLanguage}
              onChange={(e) => set('defaultLanguage', e.target.value)}
              options={s.languageCodes.map((code) => ({
                value: code,
                label: LANGUAGE_CATALOG.find((l) => l.code === code)?.label ?? code,
              }))}
            />
          </Field>
        </div>
        <Field label="Enabled languages" hint="UI strings ship complete for every language below — add more in src/lib/i18n/dictionaries.ts.">
          <Chips
            options={LANGUAGE_CATALOG.map((l) => ({ value: l.code, label: `${l.flag} ${l.label}` }))}
            selected={s.languageCodes}
            onToggle={(code) => set('languageCodes', toggleIn(s.languageCodes, code))}
          />
        </Field>
      </Section>
      )}

      {/* Social */}
      {shows('social') && (
      <Section id="social" title="Social profiles" description="Linked from the footer and included in structured data so search engines connect your profiles to the store. Leave any of them empty to hide that icon.">
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(s.social) as (keyof typeof s.social)[]).map((key) => (
            <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
              <TextInput
                value={s.social[key]}
                placeholder={`https://${key}.com/yourstore`}
                onChange={(e) => set('social', { ...s.social, [key]: e.target.value })}
              />
            </Field>
          ))}
        </div>
      </Section>
      )}

      {/* Trust & payments */}
      {shows('trust') && (
      <Section id="trust" title="Trust & badges" description="The social-proof numbers shown across the store, and the payment badges in the footer and checkout.">
        <Callout>
          Set the review count to <strong>0</strong> on a brand-new store. Every “rated 4.8 by 12k customers” line
          disappears instead of advertising numbers you haven’t earned yet — and the badges below are separate from
          the provider that actually takes the money.
        </Callout>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Average rating">
            <NumberInput min={0} max={5} step={0.1} value={s.trust.ratingValue} onChange={(v) => set('trust', { ...s.trust, ratingValue: v === '' ? 0 : v })} />
          </Field>
          <Field label="Review count">
            <NumberInput min={0} value={s.trust.ratingCount} onChange={(v) => set('trust', { ...s.trust, ratingCount: v === '' ? 0 : v })} />
          </Field>
          <Field label="Guarantee (days)">
            <NumberInput min={0} value={s.trust.guaranteeDays} onChange={(v) => set('trust', { ...s.trust, guaranteeDays: v === '' ? 0 : v })} />
          </Field>
        </div>
        <Field label="Payment badges shown" hint="Only show what a buyer can actually use at checkout.">
          <Chips
            options={PAYMENT_METHODS.map((p) => ({ value: p, label: PAYMENT_LABELS[p] ?? p }))}
            selected={s.payments}
            onToggle={(p) => set('payments', toggleIn(s.payments, p))}
          />
        </Field>
      </Section>
      )}

      {/* Analytics & privacy */}
      {shows('analytics') && (
      <Section
        id="analytics"
        title="Analytics & privacy"
        description="Measure what the store is doing, without breaking cookie law. Nothing loads until you pick a provider here, and once you do, the consent banner appears automatically so the tracker only starts after the visitor agrees."
      >
        <Field label="Analytics provider" hint={activeAnalyticsProvider?.description}>
          <OptionCards<AnalyticsProvider>
            value={s.analytics.provider}
            onChange={(v) => set('analytics', { ...s.analytics, provider: v })}
            options={ANALYTICS_PROVIDER_CATALOG.map((p) => ({
              value: p.value,
              label: p.label,
              description: p.description,
            }))}
          />
        </Field>

        {s.analytics.provider !== 'none' && (
          <>
            <Field
              label={activeAnalyticsProvider?.idLabel ?? 'Site ID'}
              hint={activeAnalyticsProvider?.idHint}
            >
              <TextInput
                value={s.analytics.siteId}
                placeholder={s.analytics.provider === 'ga4' ? 'G-XXXXXXXXXX' : 'your-store.com'}
                onChange={(e) => set('analytics', { ...s.analytics, siteId: e.target.value })}
              />
            </Field>
            <Field
              label="Custom script URL"
              hint="Optional. Point at a self-hosted instance, or proxy the script through your own domain so ad-blockers don’t drop it."
            >
              <TextInput
                value={s.analytics.scriptUrl}
                placeholder="Leave empty to use the provider’s default"
                onChange={(e) => set('analytics', { ...s.analytics, scriptUrl: e.target.value })}
              />
            </Field>
          </>
        )}

        <Field label="Cookie consent banner">
          <Toggle
            checked={s.consent.enabled}
            onChange={(v) => set('consent', { ...s.consent, enabled: v })}
            label="Ask before loading analytics"
            description={
              s.analytics.provider === 'none'
                ? 'No provider selected, so the banner stays hidden either way — visitors are never asked about cookies you don’t set.'
                : 'Required if you sell into the EU or UK. Switch off only if you are certain your market doesn’t require prior consent — analytics will then run for every visitor.'
            }
          />
        </Field>

        {s.consent.enabled && s.analytics.provider !== 'none' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Banner title">
                <TextInput
                  value={s.consent.title}
                  onChange={(e) => set('consent', { ...s.consent, title: e.target.value })}
                />
              </Field>
              <Field label="Privacy policy link">
                <TextInput
                  value={s.consent.policyHref}
                  placeholder="/pages/privacy"
                  onChange={(e) => set('consent', { ...s.consent, policyHref: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Banner message">
              <TextArea
                rows={3}
                value={s.consent.message}
                onChange={(e) => set('consent', { ...s.consent, message: e.target.value })}
              />
            </Field>
          </>
        )}
      </Section>
      )}

      {/* SEO & domain */}
      {shows('seo') && (
      <Section id="seo" title="SEO & domain" description="Canonical URLs, sitemap, Open Graph images and JSON-LD resolve from the deployment automatically — set the fallback URL here and NEXT_PUBLIC_SITE_URL once you have a custom domain.">
        <Field label="Fallback site URL" hint={`Currently resolving to: ${config.meta.siteUrl}${config.meta.siteUrlFromEnv ? ' (from environment — that wins over this field)' : ''}`}>
          <TextInput value={s.url} onChange={(e) => set('url', e.target.value)} placeholder="https://your-store.com" />
        </Field>
        <Field label="Site language code" hint="The <html lang> attribute — e.g. en, da, de.">
          <TextInput value={s.locale} onChange={(e) => set('locale', e.target.value)} className="max-w-[120px]" placeholder="en" />
        </Field>
      </Section>
      )}

      {/* Catalogue */}
      {shows('catalogue') && (
      <Section id="catalogue" title="Catalogue" description="Manage the products themselves on the Products page.">
        <Toggle
          checked={s.hideDemoCatalog}
          onChange={(v) => set('hideDemoCatalog', v)}
          label="Hide the demo catalogue"
          description={
            config.customProducts.length === 0
              ? 'Add at least one product of your own first (Products page).'
              : `Only your ${config.customProducts.length} product${config.customProducts.length > 1 ? 's' : ''} will be visible in the store.`
          }
        />
      </Section>
      )}

      <Problems problems={problems} />

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] border-t border-line bg-surface/95 backdrop-blur">
        <div className="container-page flex items-center justify-between gap-4 py-3">
          <p className="text-sm text-ink-muted">
            {!config.meta.writable
              ? 'Read-only deployment — run the studio locally to edit.'
              : dirty
                ? 'Unsaved changes — ⌘/Ctrl+S to save.'
                : 'All changes saved to src/config/store-settings.json.'}
          </p>
          <div className="flex items-center gap-3">
            {savedAt && !dirty && problems.length === 0 && !saving && (
              <span className="flex items-center gap-1.5 text-sm text-success">
                <Check size={15} /> Saved
              </span>
            )}
            <button onClick={save} disabled={saving || !config.meta.writable} className="btn-primary px-8">
              {saving && <Loader2 size={15} className="animate-spin" />} Save settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
