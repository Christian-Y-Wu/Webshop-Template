import type {
  AiConfig,
  AnalyticsConfig,
  CheckoutConfig,
  ColorModeDefault,
  ConsentConfig,
  FeatureFlags,
  HeroContent,
  HomeSections,
  ImageryConfig,
  NewsletterContent,
  SocialLinks,
  StoreSettings,
  StoryContent,
  TrustConfig,
} from '@/config/settings-schema';
import type { AdminConfig } from '@/components/admin/use-admin-config';

/* ==========================================================================
   THE DRAFT — one fully-populated settings object that the studio edits.

   `store-settings.json` is a sparse overrides file, but a form is much easier
   to reason about when every field has a value. So the studio flattens the
   effective config (defaults + overrides) into a complete draft, edits that,
   and writes the whole thing back. Both the big settings form and the setup
   wizard start here, so they can never disagree about the shape.
   ========================================================================== */

export type SettingsDraft = Required<
  Omit<
    StoreSettings,
    | 'colorMode'
    | 'accentColor'
    | 'hero'
    | 'story'
    | 'newsletter'
    | 'homeSections'
    | 'analytics'
    | 'consent'
    | 'ai'
    | 'checkout'
    | 'imagery'
    | 'features'
    | 'social'
    | 'trust'
  >
> & {
  // These are Partial<> in the overrides file but always complete in a draft,
  // so the forms can read `draft.features.wishlist` without a fallback.
  features: FeatureFlags;
  social: SocialLinks;
  trust: TrustConfig;
  colorMode: { default: ColorModeDefault; showToggle: boolean };
  accentColor: string | null;
  hero: HeroContent;
  story: StoryContent;
  newsletter: NewsletterContent;
  homeSections: HomeSections;
  analytics: AnalyticsConfig;
  consent: ConsentConfig;
  ai: AiConfig;
  checkout: CheckoutConfig;
  imagery: ImageryConfig;
};

/** Deep-ish copy so editing the draft never mutates the loaded config. */
export function draftFromConfig(c: AdminConfig): SettingsDraft {
  const e = c.effective;
  return {
    name: e.name,
    legalName: e.legalName,
    tagline: e.tagline,
    description: e.description,
    url: e.url,
    locale: e.locale,
    theme: e.theme,
    fontPreset: e.fontPreset,
    colorMode: { ...e.colorMode },
    accentColor: e.accentColor,
    storeMode: e.storeMode,
    featuredProductSlug: e.featuredProductSlug,
    email: e.email,
    phone: e.phone,
    address: e.address,
    social: { ...e.social },
    announcements: e.announcements.map((a) => ({ ...a })),
    countdownTo: e.countdownTo,
    countdownLabel: e.countdownLabel,
    hero: { ...e.hero },
    story: { ...e.story, milestones: e.story.milestones.map((m) => ({ ...m })) },
    newsletter: { ...e.newsletter },
    homeSections: { ...e.homeSections },
    features: { ...e.features },
    freeShippingThreshold: e.freeShippingThreshold,
    giftWrapPrice: e.giftWrapPrice,
    discountCodes: e.discountCodes.map((d) => ({ ...d })),
    defaultCurrency: e.defaultCurrency,
    currencyCodes: e.currencies.map((x) => x.code),
    defaultLanguage: e.defaultLanguage,
    languageCodes: e.languages.map((x) => x.code),
    trust: { ...e.trust },
    analytics: { ...e.analytics },
    consent: { ...e.consent },
    ai: { ...e.ai, suggestions: [...e.ai.suggestions] },
    checkout: { ...e.checkout },
    imagery: { ...e.imagery },
    payments: [...e.payments],
    hideDemoCatalog: e.hideDemoCatalog,
    setupComplete: e.setupComplete,
  };
}

/** Normalise a draft into the payload the save API accepts. */
export function toSettings(draft: SettingsDraft): StoreSettings {
  return {
    ...draft,
    // Empty accent means "keep the theme preset's own accent".
    accentColor: draft.accentColor || null,
    ai: { ...draft.ai, suggestions: draft.ai.suggestions.filter((x) => x.trim()) },
  };
}
