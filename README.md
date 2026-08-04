# AURA — Premium Webshop Template

A complete, production-ready storefront template built with **Next.js 14 (App Router)**, **TypeScript** and **Tailwind CSS**. It looks and feels like a premium commercial Shopify theme (think *Prestige / Impulse / Shrine*) and is engineered to be **re-skinned for a new store in minutes** — change a few config and data files, and you have a brand-new shop.

Niche-agnostic by design: fashion, beauty, electronics, home, fitness, supplements, pets, food, or digital goods.

```
Editorial serif + clean sans · warm ivory canvas · configurable accent
Light & dark mode · admin studio · fully responsive · accessible
SEO-optimized · animated · i18n-complete in 5 languages
```

**New:** a password-protected **Admin Studio** at `/admin` — one big form
where the store owner fills out *everything* (brand, products, design,
features, SEO) with zero code. See [Admin Studio](#-admin-studio-admin).

---

## 🎚 Two store modes — one product, or a full catalogue

This template is built to grow with you. A **single line of config** switches the
entire storefront between two experiences:

| Mode | Best for | What you get |
| --- | --- | --- |
| **`single`** *(default)* | Launching with **one product** (or just a few) | The homepage becomes a focused, conversion-first **product landing page**. Navigation collapses to the essentials — no mega-menu, no category browsing. |
| **`catalog`** | A **full multi-product shop** | The complete storefront: mega-menu, collections, category grids, featured rails, search. |

Set it in [`src/config/site.ts`](src/config/site.ts):

```ts
storeMode: 'single',                       // 'single' | 'catalog'
featuredProductSlug: 'aria-merino-sweater' // the one product 'single' mode revolves around
```

**Start in `single`** and sell your one product beautifully. When your range
grows and customers need to browse and filter, flip `storeMode` to `catalog` —
the header, footer, homepage and navigation all adapt automatically. You never
outgrow the template; you just add products and change one line.

> The logic lives in [`src/lib/store-mode.ts`](src/lib/store-mode.ts) and the two
> navigation sets in [`src/config/navigation.ts`](src/config/navigation.ts). The
> single-product homepage is [`single-product-home.tsx`](src/components/home/single-product-home.tsx).

---

## ✨ Highlights

- **Admin Studio** — a secure `/admin` cockpit: a five-step setup wizard, one big searchable settings form, a product manager and a self-updating launch checklist. Configure the whole store without touching code.
- **Setup wizard** — [`/admin/setup`](src/components/admin/setup-wizard.tsx) asks the five things that can't be guessed (store type, brand, design, payments, assistant) and writes the same config file the full studio does. Everything else keeps working on sensible defaults.
- **Swappable payments** — Stripe, PayPal, Mollie, any hosted payment link, or bank transfer/invoice — chosen from a dropdown, not a rewrite. One `startCheckout` contract behind them all ([`src/lib/payments`](src/lib/payments/index.ts)), and the studio shows which keys each one is still missing.
- **AI shop assistant** — an optional chat widget that answers from *your* catalogue, policies and FAQ ([`/api/chat`](src/app/api/chat/route.ts)). Powered by Claude when `ANTHROPIC_API_KEY` is set; falls back to FAQ matching when it isn't, so it works on a fresh clone and never invents an answer.
- **AI copy assist** — "write this for me" buttons on the tagline, hero, founder story and newsletter fields. Drafts land in the form for you to edit; nothing is saved until you press Save.
- **Design system with real range** — 8 theme presets × 4 typography pairings × any accent colour, all switchable in the studio. Hundreds of distinct looks from the same components.
- **Homepage composer** — every homepage section (story, testimonials, Instagram, journal, newsletter…) toggles on/off in the admin, and the hero, founder-story and newsletter copy are all editable there too. No layout surgery.
- **Optional founder story & history** — a beautiful, ready-made section with founder portrait, pull quote and company timeline. Fill in your own story or ship the elegant placeholder until you have one.
- **Light & dark mode** — flash-free, system-aware, persisted per visitor; the store picks the default and can hide the toggle.
- **Fully designed pages** — homepage, product, collection, cart, checkout, search, account, blog, policies, contact, 404.
- **Working account flow** — register/sign-in/sign-out demo with a personalised dashboard (clearly labeled, per-browser, no passwords stored) and a one-file seam to plug in Auth.js/Clerk/Shopify accounts.
- **Security-hardened** — rate-limited constant-time admin login, signed HttpOnly sessions, CSRF checks, strict security headers, validated checkout input. See [SECURITY.md](SECURITY.md).
- **Config-driven** — brand, currencies, languages, announcements, feature flags all live in [`src/config`](src/config); your overrides live in one portable JSON file.
- **Zero image assets required** — a deterministic placeholder system ([`MediaImage`](src/components/ui/media-image.tsx)) makes a fresh install look complete. Five art styles (studio, duotone from your accent, mesh, linen, mono), optional film grain and brand monogram, product framing and hover treatment — all set in the studio. Drop in real photos any time.
- **Commerce state** — cart, wishlist, compare, recently-viewed, save-for-later, currency & locale — all persisted to `localStorage`.
- **Real checkout** — hosted checkout with the provider of your choice, working discount codes re-validated server-side, totals recomputed on the server before anything is charged, and an honest demo mode when nothing is configured yet (see [Taking payments](#-taking-payments)).
- **Forms that actually deliver** — the contact form and every newsletter sign-up post to real API routes and arrive by email (Resend) or a JSON webhook (Zapier, Slack, a spreadsheet, your CRM). Rate-limited, honeypot-protected, same-origin checked. See [Receiving customer messages](#-receiving-customer-messages).
- **Analytics with consent built in** — Plausible, GA4 or Umami, chosen in the studio, plus the standard ecommerce funnel (`view_item` → `add_to_cart` → `begin_checkout` → `purchase`, and search terms). Nothing loads until the visitor agrees.
- **GDPR cookie banner** — granular categories, reject as easy as accept, re-openable from the footer. Hides itself entirely when the store sets no tracking cookies.
- **Conversion features** — slide-out cart, free-shipping progress bar, quick add, quick view, sticky add-to-cart, countdown timers, gift wrapping, newsletter popup and social-proof toasts that never stack or overlap, live-chat widget.
- **Typo-tolerant search** — ranked, fuzzy product search (Fuse.js), not just plain substring matching.
- **Internationalization** — currency + language switcher, complete UI dictionaries for English, Danish, German, French and Spanish, graceful fallback, localized pricing, `<html lang>`/RTL aware.
- **SEO** — per-page metadata, Open Graph + Twitter cards, dynamic OG image, JSON-LD (Organization, WebSite, Product, Breadcrumb, FAQ), `sitemap.xml`, `robots.txt`, canonical URLs, breadcrumbs.
- **Accessible** — keyboard nav, focus-visible rings, skip link, ARIA labels, `prefers-reduced-motion` support, and every drawer/modal/lightbox traps focus and restores it on close.
- **Touch-friendly gallery** — swipeable product images and lightbox on mobile (Embla Carousel), hover-zoom on desktop.
- **Fast** — static generation for all catalogue pages, `next/image`, lazy reveal-on-scroll, skeleton loaders.

---

## 🚀 Getting started

```bash
npm install
npm run setup    # guided: brand, accent colour, store mode, first product, admin password
npm run dev      # http://localhost:3000  ·  admin at /admin
npm run build    # production build
npm run start    # serve the production build
```

Requires Node 18.18+ (tested on Node 24).

`npm run setup` is the fastest path from "cloned the repo" to a branded,
running store — it asks a few questions, writes the answers into the config
files, and can generate your Admin Studio password. From there, do the rest
visually at **`/admin`**.

Copy [`.env.example`](.env.example) to `.env.local` if you want real Stripe
Checkout — see [Taking payments](#-taking-payments) below. Nothing in
`.env.local` is required to run the template.

**📖 Full walk-through:** [docs/SETUP-GUIDE.md](docs/SETUP-GUIDE.md) ·
**✅ Printable checklist:** [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md)

---

## 🎛 Admin Studio (`/admin`)

The template's answer to "make launching as SaaS-easy as possible": a
password-protected studio where the owner answers questions and the store is
configured — no code, no hunting through files.

| Page | Covers |
| --- | --- |
| **Setup wizard** | The five-minute path: store type → brand → design → payments → assistant. Writes the same config file as the studio, so you can leave for the full form at any point. Only shown as a prompt until you finish it once. |
| **Store settings** | Everything, in one searchable form: brand & identity, contact, store mode + featured product, design (8 themes × 4 font pairings × accent × corner style), **imagery** (5 placeholder art styles, grain, monogram, product framing, hover), announcements & countdown, homepage composer (14 section toggles + hero copy), founder story & timeline, newsletter copy, **16 feature flags** grouped by intent, **payments & checkout** (provider, keys status, shipping, tax, express), **AI assistant** (model, greeting, suggested questions, private knowledge, hand-off), discount codes, currencies & languages, social links, trust numbers, payment badges, analytics & consent, SEO/domain, demo-catalogue visibility. One Save button, or ⌘/Ctrl+S from anywhere. |
| **Products** | Add, edit, duplicate and delete products (title, price, images, colours, sizes, collections, stock, flags). Demo products can be duplicated as starting points. |
| **Launch checklist** | Live launch progress — most items tick themselves as the config changes, including which payment keys are still missing and whether the assistant is grounded in real content. |

Finding things in a form this size is the job of the toolbar at the top: type
`paypal`, `dark mode` or `chat` and everything else collapses away; the jump
links below it scroll straight to a section. Unsaved changes are announced in
the save bar and guarded on tab-close.

How it works (and why it's safe):

- Enabled only when `ADMIN_PASSWORD` is set (`npm run setup` generates one).
  Login is rate-limited with constant-time comparison; sessions are signed
  HttpOnly cookies verified by middleware on every request.
- Saving writes two plain JSON files — [`src/config/store-settings.json`](src/config/store-settings.json)
  and [`src/lib/data/custom-products.json`](src/lib/data/custom-products.json) —
  which hot-reload the dev server instantly (keep the storefront open in a
  second tab as a live preview) and get committed with your repo.
- **Writes only work in local dev.** A deployed store is immutable: even a
  stolen admin session can't deface it. Edit locally → commit → deploy.
- Those two JSON files *are* the store's identity — copy them into a fresh
  clone of the template and you've re-created the store. That's the whole
  re-use story for spinning up store #2, #3, … (details in the
  [setup guide](docs/SETUP-GUIDE.md#-reusing-the-template-for-your-next-store)).

---

## 🚀 Deploy

The template is a standard Next.js app — deploy it anywhere Next runs
(Vercel, Netlify, Cloudflare, a Node server, Docker). One click on Vercel:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Christian-Y-Wu/Webshop-Template)

**SEO just works on the first deploy.** Canonical URLs, Open Graph images,
JSON-LD, `sitemap.xml` and `robots.txt` all use the store's public URL, which
resolves automatically from the environment ([`src/lib/site-url.ts`](src/lib/site-url.ts)) —
you don't have to edit any code:

| Priority | Source | When it's used |
| --- | --- | --- |
| 1 | `NEXT_PUBLIC_SITE_URL` | Set this once you point a **custom domain** at the store |
| 2 | `VERCEL_PROJECT_PRODUCTION_URL` | Vercel's stable production domain (auto-injected) |
| 3 | `VERCEL_URL` | The per-deployment URL for preview builds (auto-injected) |
| 4 | `siteConfig.url` | The fallback in [`src/config/site.ts`](src/config/site.ts) |

So a fresh Vercel deploy is correctly indexable immediately; add your custom
domain and set `NEXT_PUBLIC_SITE_URL` when you have one. For real payments, add
`STRIPE_SECRET_KEY` in your host's environment variables (see below).

---

## 🎨 Rebranding checklist

**The easy way: open `/admin` and fill out the form.** Everything the studio
writes can also be edited by hand — it's all data, no component surgery:

| To change… | Edit |
| --- | --- |
| **Anything the studio covers** (brand, mode, design, features, discounts, i18n, socials, trust, SEO) | [`src/config/store-settings.json`](src/config/store-settings.json) — or the defaults in [`src/config/site.ts`](src/config/site.ts) |
| **Your products** | [`src/lib/data/custom-products.json`](src/lib/data/custom-products.json) — or `/admin/products` |
| Header mega-menu & footer links | [`src/config/navigation.ts`](src/config/navigation.ts) |
| Colours, fonts, radius, shadows | [`src/app/globals.css`](src/app/globals.css) (CSS variables) + [`tailwind.config.ts`](tailwind.config.ts) |
| Demo catalogue (or delete it) | [`src/lib/data/products.ts`](src/lib/data/products.ts) |
| Collections | [`src/lib/data/collections.ts`](src/lib/data/collections.ts) |
| Reviews / testimonials / blog / FAQ / policy pages | [`src/lib/data/`](src/lib/data) |
| UI translations (5 languages ship complete) | [`src/lib/i18n/dictionaries.ts`](src/lib/i18n/dictionaries.ts) |

### Change the design

The whole theme is driven by CSS custom properties in [`globals.css`](src/app/globals.css). To restyle, edit the accent trio:

```css
:root {
  --color-accent: 178 88 63;      /* space-separated RGB channels */
  --color-accent-soft: 240 226 219;
  --color-accent-ink: 255 255 255;
}
```

**Eight ready-made theme presets** ship in the same file — pick one from the
visual swatch picker in the studio's Design section (or set `theme` in `site.ts`):

```ts
theme: 'midnight'
// '' (ivory) | 'midnight' | 'botanic' | 'cobalt' | 'noir' | 'blush' | 'sand' | 'orchid'
```

**Four typography pairings** switch the whole store's type in one click
(`fontPreset` in `site.ts`, or the Design section):

```ts
fontPreset: 'editorial'
// 'editorial' (Fraunces serif) | 'modern' (Space Grotesk) | 'classic' (Playfair) | 'minimal' (all Inter)
```

Any theme × any font pairing × any accent colour — hundreds of distinct
storefronts from the same components, no CSS required.

Visitors also get a **light/dark toggle** in the header (flash-free,
system-aware, persisted). The store chooses the default mode — and whether
the toggle shows at all — in the studio's Design section.

### Compose the homepage

Every homepage section is optional. In the studio's **Homepage** section,
toggle any of the 14 sections (featured collections, value props, founder
story, testimonials, journal, Instagram, FAQ, newsletter…) and the page
recomposes without gaps — in both store modes. The same panel edits the hero
headline & CTAs, the **founder story** (portrait quote, origin story, milestone
timeline) and the newsletter band's copy. Defaults live in
[`src/config/site.ts`](src/config/site.ts) as polished placeholder content, so
the store looks finished before you've written a word.

### Use real product photos

Add a `src` to any image and the placeholder is replaced by an optimized `next/image`:

```ts
images: [{ seed: 'aria-1', alt: 'Aria sweater', src: 'https://…/aria.jpg' }]
```

Add the image host to `remotePatterns` in [`next.config.mjs`](next.config.mjs).

### Keep content cross-references honest

Products reference collection handles and each other (`pairsWith`), and
`site.ts` points at a `featuredProductSlug` — plain strings that TypeScript
can't check for you. `npm run validate` (runs automatically before `dev` and
`build`) catches a typo'd reference before it silently produces an empty
collection page, with a "did you mean…" suggestion:

```bash
npm run validate
```

---

## 🗂 Project structure

```
src/
├─ app/                     # App Router routes
│  ├─ layout.tsx            # Root: fonts, metadata, providers, chrome
│  ├─ page.tsx              # Homepage (composed sections)
│  ├─ products/[slug]/      # Product detail (SSG)
│  ├─ collections/          # Index + [handle] with filters
│  ├─ blog/                 # Index + [slug]
│  ├─ pages/                # About, contact, FAQ, policies…
│  ├─ account/              # Login, register, dashboard, orders…
│  ├─ cart / checkout / search
│  ├─ sitemap.ts robots.ts manifest.ts opengraph-image.tsx
│  └─ error.tsx not-found.tsx loading.tsx
├─ components/
│  ├─ layout/               # Header, mega-menu, footer, drawers…
│  ├─ home/                 # Homepage sections
│  ├─ product/              # Card, gallery, buy-box, reviews…
│  ├─ collection/           # Filterable grid, search results
│  ├─ account/ cart/ contact/ marketing/ seo/
│  ├─ providers/            # Store + UI context
│  └─ ui/                   # Primitives (Price, Badge, Reveal…)
├─ config/                  # site + navigation
└─ lib/
   ├─ data/                 # Catalogue & content (swap these)
   ├─ i18n/                 # Translation dictionaries
   ├─ seo.ts types.ts utils.ts
```

---

## 💳 Taking payments

**Which provider takes the money is a setting, not a code change.** Pick it in
the Admin Studio → *Payments & checkout* (or in the setup wizard); the
checkout, the cart and the order emails all follow.

| Provider | Needs | Good for |
| --- | --- | --- |
| **Demo mode** | nothing | While you build. Checkout works end-to-end, explains that payment isn't live, charges nobody. |
| **Stripe** | `STRIPE_SECRET_KEY` | Cards, Apple Pay, Google Pay, local methods. The most complete option. |
| **PayPal** | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` (+ `PAYPAL_ENV=live`) | Fastest account to open, and the wallet many shoppers already have. |
| **Mollie** | `MOLLIE_API_KEY` | iDEAL, Bancontact, SEPA, cards — the European default. |
| **Payment link** | a URL | Any hosted checkout you already have: a Stripe/PayPal link, Gumroad, Payhip, Ko-fi. No keys. |
| **Bank transfer / invoice** | a delivery channel (below) | Take the order now, get paid out of band. The buyer sees your instructions and a reference; the order lands in your inbox or webhook. |

All of them go through one contract in [`src/lib/payments`](src/lib/payments/index.ts):

```
Pay clicked → POST /api/checkout → startCheckout(order)
                                    → { kind: 'redirect', url }      hosted checkout / link
                                    → { kind: 'placed', reference }  invoice & bank transfer
                                    → { kind: 'unavailable', … }     demo mode or missing keys
```

Adding a provider is one entry in `PAYMENT_PROVIDER_CATALOG` (the studio picks
it up automatically, env-var status included) plus one function. Nothing else
in the app changes.

Two things are never trusted from the browser: **the totals** (shipping, tax
and the discount are recomputed server-side by
[`computeTotals`](src/lib/order-totals.ts) before anything is charged) and
**the discount code** (re-validated against the configured codes). Charges
always use `siteConfig.defaultCurrency` — the multi-currency switcher
elsewhere is illustrative and never moves real money.

PayPal note: approving an order doesn't take the money, capturing it does.
[`/api/checkout/return`](src/app/api/checkout/return/route.ts) captures on the
way back before showing the success page.

---

## 🤖 The AI assistant

An optional chat widget that answers shoppers from **your** store — the live
catalogue, the policy pages, the FAQ, plus any private notes you add in the
studio. Assembled in [`src/lib/ai/store-context.ts`](src/lib/ai/store-context.ts),
answered by [`/api/chat`](src/app/api/chat/route.ts).

- **With `ANTHROPIC_API_KEY`** it answers with Claude (pick Opus 5, Sonnet 5 or
  Haiku 4.5 in the studio). The key is server-side only and never reaches the
  browser; the system prompt is cached so follow-up messages cost a fraction of
  the first.
- **Without a key** the same widget still works, matching questions against
  your FAQ and catalogue and handing off to your support email when it can't
  help. A fresh clone has a working help button on day one.
- **Grounded on purpose.** It's told to hand off rather than guess, it can't
  look up orders or see customer data, and it's given no discount codes it
  shouldn't share. It updates itself the moment you edit a product or an FAQ
  answer — which also means anything wrong in there gets repeated confidently,
  so keep them honest.
- Rate-limited per IP, with a capped history and reply length, so an abandoned
  tab can't run up a bill.

The same key powers **copy assist** in the studio: *write this for me* buttons
on the tagline, hero, founder story and newsletter fields. Drafts land in the
form for you to edit — nothing is written to disk until you press Save, and the
model is told never to invent awards, ratings or customer counts.

---

## 📬 Receiving customer messages

The contact form and all three newsletter sign-ups (homepage band, footer,
welcome popup) post to `/api/contact` and `/api/newsletter`. Configure **at
least one** delivery channel before launch — the Admin Studio's launch
checklist flags this under *Customer messages* until you do.

**Option A — email (simplest).** Create a free [Resend](https://resend.com)
account, make an API key, then in `.env.local` (and your host's env vars):

```bash
RESEND_API_KEY=re_…
CONTACT_TO_EMAIL=you@your-store.com
# CONTACT_FROM_EMAIL=hello@your-store.com   # after verifying your domain
```

Replies in your inbox go straight back to the customer — the sender's address
is set as `Reply-To`.

**Option B — a webhook.** One JSON POST to anything: Zapier, Make, n8n, Slack,
Discord, a Google Sheet, your CRM.

```bash
NOTIFY_WEBHOOK_URL=https://hooks.zapier.com/…
# NOTIFY_WEBHOOK_SECRET=…   # sent as X-Webhook-Secret so you can verify it
```

The payload carries both `fields` (labelled and ordered, for humans) and
`data` (a flat object, for mapping onto spreadsheet columns), plus a `text`
key that Slack and Discord render directly.

Both can run at once — e.g. email for contact messages, a spreadsheet for the
mailing list. With **neither** configured the store is in demo mode:
submissions are validated and logged to the server console, and the storefront
still shows its normal confirmation, but nothing is delivered.

Every submission is rate-limited per IP, checked for same origin, capped in
length, stripped of control characters, and screened by an invisible honeypot
field ([`src/lib/form-submission.ts`](src/lib/form-submission.ts)).

---

## 📈 Analytics & cookie consent

Choose a provider in **Admin Studio → Analytics & privacy** — Plausible, GA4 or
Umami — and paste the one ID it needs. Nothing is stored in `.env`; it's a
setting, so it travels with `store-settings.json` to your next store.

The storefront emits a standard ecommerce funnel out of the box:

| Event | Fired when |
| --- | --- |
| `view_item` | a product page is opened |
| `add_to_cart` / `remove_from_cart` | the cart changes, from anywhere |
| `view_cart` | the cart page is reached with items in it |
| `begin_checkout` | the Pay button is pressed |
| `purchase` | the success page loads (total comes from Stripe, not the client) |
| `search` | a search settles (debounced) — including zero-result terms |
| `newsletter_signup` | any of the three sign-up forms succeeds |

**Consent comes first.** No third-party script is requested until the visitor
accepts, which is the part most cookie banners get wrong. The banner offers
*Accept all*, *Reject optional* and per-category *Customise*, with reject given
equal weight — anything less isn't valid consent under GDPR. Dismissing the
banner records a rejection rather than leaving it ambiguous, and the footer's
*Cookie settings* link lets a visitor change their mind.

With no analytics provider selected, the store sets no tracking cookies at all
and the banner never appears. Stores selling only where prior consent isn't
required can turn the banner off in the studio; analytics then runs for
everyone. Both the provider choice and that switch are reported in the launch
checklist.

Add `analytics.scriptUrl` to point at a self-hosted Plausible/Umami, or to
proxy the script through your own domain so ad-blockers don't drop it.

---

## 🧩 Connecting a real backend

Product data is still static (this is a **frontend template**) — to go live with a real catalogue:

- Replace the functions in [`src/lib/data/products.ts`](src/lib/data/products.ts) / `collections.ts` with fetches to **Shopify Storefront API**, Medusa, Swell, BigCommerce, etc.
- Extend [`src/app/api/checkout/route.ts`](src/app/api/checkout/route.ts) to price line items from that backend instead of trusting the client cart.
- Swap the demo customer auth in [`src/components/providers/auth-provider.tsx`](src/components/providers/auth-provider.tsx) for Auth.js, Clerk, Supabase Auth or your platform's customer accounts — the account UI already consumes its `user / login / register / logout` interface.
- Push newsletter sign-ups into your ESP (Klaviyo, Mailchimp…) by adding a channel to [`src/lib/notify.ts`](src/lib/notify.ts) — or just point `NOTIFY_WEBHOOK_URL` at an automation that does it. See [Receiving customer messages](#-receiving-customer-messages).

The `CartLine` / `Product` types in [`src/lib/types.ts`](src/lib/types.ts) are the contract to map against.

---

## ✅ Testing & validation

```bash
npm run validate  # content cross-reference checks (also runs before dev/build)
npm test          # Vitest + React Testing Library smoke tests
```

---

## 🛠 Tech

Next.js 14 · React 18 · TypeScript · Tailwind CSS 3 · Framer Motion · lucide-react ·
Embla Carousel · Fuse.js (search) · Stripe · Inter + Fraunces + Space Grotesk + Playfair (`next/font`) ·
Vitest + React Testing Library · `tsx` + `prompts` (setup/validation scripts).

---

## 📚 Docs

- [docs/SETUP-GUIDE.md](docs/SETUP-GUIDE.md) — clone → configure → deploy, step by step, plus how to reuse the template for your next store.
- [docs/LAUNCH-CHECKLIST.md](docs/LAUNCH-CHECKLIST.md) — printable go-live checklist (the live version is `/admin/launch`).
- [SECURITY.md](SECURITY.md) — the security model, what's hardened, and the two documented limitations to fix before scaling.

---

*AURA ships with placeholder content and is provided as a starter template. Replace branding, imagery and copy before launching a real store.*
