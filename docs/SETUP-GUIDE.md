# 🚀 Setup Guide — from clone to live store

The complete, do-this-then-that path. Total time for a first launch:
**about an hour**, most of it writing your own product copy.

> **TL;DR** — `npm install` → `npm run setup` → `npm run dev` → open
> **http://localhost:3000/admin** and fill out the big form → push → live.

---

## Step 0 — What you need

- **Node 18.18+** (`node -v` to check)
- A **GitHub** account (to host the code)
- A **Vercel** account (free) or any Next.js host, when you're ready to deploy
- A **Stripe** account, when you're ready to take payments

## Step 1 — Install & bootstrap (5 min)

```bash
npm install
npm run setup     # answers a few questions, brands the store,
                  # generates your Admin Studio password
npm run dev       # → http://localhost:3000
```

`npm run setup` asks for the store name, accent colour, store mode and your
first product, and can enable the **Admin Studio** with a generated password
(saved to `.env.local` — keep it somewhere safe).

If you skipped setup, enable the studio by hand: create `.env.local` with

```
ADMIN_PASSWORD=pick-a-long-passphrase
```

## Step 2 — The Admin Studio: one form to rule them all (20–30 min)

Open **http://localhost:3000/admin** and sign in. This is the SaaS-style
cockpit of the template — everything an owner needs, no code.

**In a hurry? Take the wizard.** `/admin/setup` (linked at the top of every
studio page until you finish it) asks the five things nobody can guess for
you — store type, brand, design, payments, assistant — and saves the same
config file the full form does. Five minutes to a store that's recognisably
yours; come back to the full studio for the rest whenever you like.

**Or start at the top of Store settings: pick a Store type.** The first block is a
one-click starter for the kind of shop you're building — Fashion, Beauty,
Single-product/DTC, Digital downloads, Food & drink, Home, Tech, or a Services
studio. Picking one sets a matching theme, homepage layout, feature mix and
starter copy so you're fine-tuning a store that already fits your niche instead
of reshaping the demo from scratch. It's a starting point, not a lock-in, and
it never touches your brand name, products or contact details.

| Page | What you do there |
| --- | --- |
| **Setup wizard** | The short path: store type → brand → design → payments → assistant. |
| **Store settings** | The big form: **store type starter**, brand, contact, store mode, design (8 theme presets, 4 font pairings, accent colour, corner style, light/dark), **imagery** (placeholder art style, grain, monogram, product framing, hover), announcements, homepage composer (per-section toggles + hero copy), founder story & timeline, newsletter copy, 16 feature toggles, **payments & checkout**, **AI assistant**, discount codes, currencies & languages, social links, trust numbers, analytics & consent, SEO/domain. One Save button. |
| **Products** | Add/edit/delete your products; duplicate demo entries as starting points; hide the demo catalogue when yours are ready. |
| **Launch checklist** | Live progress toward launch — items tick themselves as you configure. |

Keep the storefront open in a second tab — every save hot-reloads it
instantly, so it doubles as a live preview.

Two things make the long form manageable: the **search box** at the top (type
`paypal`, `grain`, `dark mode` — everything else collapses away) and
**⌘/Ctrl+S**, which saves from anywhere on the page.

What the studio actually does: it writes two small JSON files —
`src/config/store-settings.json` and `src/lib/data/custom-products.json`.
They're plain, hand-editable, and **they are your store**: commit them like
any other code. That's also why the deployed site can't be defaced through
the admin — the live site is immutable; edits only happen on your machine.

**Work through the Launch checklist top to bottom.** It's the same list as
[LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md), but self-updating.

## Step 3 — Content that isn't in the studio (10–20 min)

A few content files are worth a quick pass in your editor:

| Content | File |
| --- | --- |
| Policy pages (shipping, returns, privacy, terms) | `src/lib/data/pages.ts` |
| FAQ | `src/lib/data/faq.ts` |
| Blog posts (or delete the demo ones) | `src/lib/data/blog.ts` |
| Reviews & testimonials (replace or empty the demo ones) | `src/lib/data/reviews.ts`, `testimonials.ts` |
| Collections (if you use catalog mode) | `src/lib/data/collections.ts` |
| Header/footer navigation | `src/config/navigation.ts` |
| UI translations | `src/lib/i18n/dictionaries.ts` |

`npm run validate` (runs automatically before dev/build) catches any broken
cross-references with a "did you mean…" suggestion.

## Step 4 — Payments (10 min)

Choose the provider in **Store settings → Payments & checkout**. Each card
shows whether its keys are already set, so you can see what's missing before a
customer does. Add the keys to `.env.local`, restart `npm run dev`, and the
same choice keeps working — you never edit checkout code.

| If you have… | Choose | Then add |
| --- | --- | --- |
| Nothing yet | **Demo mode** | Nothing. Checkout works and explains that payment isn't live. |
| A Stripe account | **Stripe** | `STRIPE_SECRET_KEY` — a **test** key from the [dashboard](https://dashboard.stripe.com/test/apikeys). |
| A PayPal business account | **PayPal** | `PAYPAL_CLIENT_ID` + `PAYPAL_CLIENT_SECRET` (sandbox by default; `PAYPAL_ENV=live` when you're ready). |
| A Mollie account (EU) | **Mollie** | `MOLLIE_API_KEY`. |
| A checkout page elsewhere | **Payment link** | Paste the URL in the studio. No keys. |
| Customers who pay by transfer | **Bank transfer / invoice** | Nothing — but set up Step 4.5 first, or orders only reach your terminal. |

Then place a test order end to end and confirm you land on
`/checkout/success`. Stripe: card `4242 4242 4242 4242`, any future date, any
CVC. PayPal: a sandbox buyer account. Mollie: choose "paid" on its test screen.

While you're on that page, check **shipping and tax**: the template ships with
a flat rate and an estimated tax percentage that are placeholders, not advice.

Swap to live keys **in your host's environment variables** on launch day —
never commit them.

## Step 4.2 — The shop assistant (5 min, optional)

The chat widget answers shoppers from your own catalogue, policies and FAQ.
It works with no setup at all — it matches questions against your FAQ and
hands off to your support email when it can't help.

To let it actually converse, add an [Anthropic API key](https://console.anthropic.com/settings/keys)
to `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-…
```

Restart, then open **Store settings → AI assistant** to set its name, opening
message, suggested questions, and — the part that matters most — *what else it
should know*: the sizing quirk, the lead time, the thing you won't ship. Your
products and policies are already given to it; that box is for what isn't
written down anywhere.

The same key switches on **write this for me** buttons on the tagline, hero,
founder story and newsletter fields. They fill the form; you still edit and
Save.

Before launch, open the widget on the storefront and ask it three things a real
customer would. If it says something wrong, the fix is almost always in
`src/lib/data/faq.ts` or your policy pages — it repeats what it's given.

## Step 4.5 — Make the forms reach you (5 min)

The contact form and the newsletter sign-ups are real: they post to
`/api/contact` and `/api/newsletter`. Until you connect a channel they run in
demo mode — submissions are logged to your terminal and nothing is delivered.
**Do this before you take real customers**, or their messages disappear.

Pick either (or both):

**Email — the fast route.** Sign up at [resend.com](https://resend.com), create
an API key, and add to `.env.local`:

```bash
RESEND_API_KEY=re_…
CONTACT_TO_EMAIL=you@your-store.com
```

On a brand-new Resend account the default sender can only deliver to your own
address — plenty for testing. Verify your domain in Resend and set
`CONTACT_FROM_EMAIL=hello@your-store.com` before launch.

**Webhook — the flexible route.** Any URL that accepts a JSON POST:

```bash
NOTIFY_WEBHOOK_URL=https://hooks.zapier.com/…
```

A Zapier or Make scenario can drop contact messages into Slack and newsletter
addresses into a Google Sheet or Mailchimp, with no code.

Restart `npm run dev`, send yourself a test message from `/pages/contact`, and
confirm it arrives. Remember to add the same variables to your host's
environment on deploy — `.env.local` is never committed.

## Step 4.6 — Analytics & the cookie banner (5 min)

In **Admin Studio → Analytics & privacy**, pick a provider:

- **Plausible** — cookie-free and EU-hosted. The least paperwork.
- **Google Analytics 4** — free and the most powerful; needs consent in the EU/UK.
- **Umami** — open-source, self-hostable, cookie-free.

Paste the single ID it asks for (your domain, a `G-…` measurement ID, or a
UUID) and save. The store then reports the full funnel — product views, cart
adds, checkout starts, purchases and search terms — with no further wiring.

The cookie banner switches itself on at the same moment, and no analytics
script loads until a visitor accepts. Leave it on if you sell anywhere in the
EU or UK. If you pick no provider, the store sets no tracking cookies and
shows no banner at all.

## Step 5 — Deploy (10 min)

The template deploys anywhere Next.js runs. On Vercel:

1. Push the repo to GitHub (with your committed settings/products JSON).
2. **Import** the repo in Vercel — no build settings needed.
3. Add env vars in Vercel → Settings → Environment Variables:
   - `STRIPE_SECRET_KEY` (when ready for real payments)
   - `RESEND_API_KEY` + `CONTACT_TO_EMAIL`, and/or `NOTIFY_WEBHOOK_URL` —
     without these the live contact form silently drops customer messages
   - `NEXT_PUBLIC_SITE_URL` (once you attach a custom domain)
   - `ADMIN_PASSWORD` — **optional**; if set, `/admin` works as a read-only
     status/checklist page. Leave unset to disable admin entirely in prod.

SEO works from the first deploy: canonicals, `sitemap.xml`, `robots.txt`,
Open Graph images and JSON-LD all resolve the public URL from the
environment automatically — even on the temporary `*.vercel.app` URL.

## Step 5.5 — Your own domain (10 min + DNS wait)

You can launch on the free `*.vercel.app` URL and add a domain any time — the
store keeps working throughout.

1. **Buy a domain** from any registrar (Namecheap, Cloudflare, Google Domains…).
2. **Attach it to the deployment.** In Vercel → your project → **Settings →
   Domains**, type the domain and click **Add**. Vercel shows the exact DNS
   records to create — typically a **CNAME** on `www` pointing at
   `cname.vercel-dns.com`, and an **A record** (or ALIAS/ANAME) on the apex
   `@`. Add those at your registrar's DNS panel.
3. **Wait for DNS** (usually minutes, up to a few hours). Vercel verifies
   automatically and issues an HTTPS certificate for you — nothing to configure.
4. **Make it canonical.** Set `NEXT_PUBLIC_SITE_URL=https://your-store.com` in
   Vercel → Settings → Environment Variables, then **Redeploy**. Now every
   canonical tag, sitemap entry, `robots.txt` line and OG image points at your
   real domain instead of the `*.vercel.app` one.
5. **Re-check** the share preview and (re)submit `/sitemap.xml` to Google
   Search Console under the new domain.

> On other hosts (Netlify, Cloudflare Pages, a VPS) the idea is identical: add
> the domain in the host, point DNS at it, then set `NEXT_PUBLIC_SITE_URL`.

## Step 6 — After launch

- Submit your domain in **Google Search Console** and submit `/sitemap.xml`.
- Check a share preview (e.g. paste your URL into opengraph.xyz or a Slack DM).
- Point the studio's social links at your real profiles.
- Read [SECURITY.md](../SECURITY.md) — especially the two documented
  limitations (demo customer auth, client-priced cart) and when to fix them.

---

## ♻️ Reusing the template for your next store

The whole store identity lives in **three files**:

```
src/config/store-settings.json      ← everything from the big form
src/lib/data/custom-products.json   ← your products
.env.local                          ← secrets (never committed)
```

To spin up store #2: clone the template fresh, copy nothing (or copy those
two JSON files as a starting point), run `npm run setup`, and fill out the
studio again. Because your customisations are data — not edits scattered
through components — template updates stay easy to pull in: your stores and
the template's code evolve independently.

Tip: keep the template repo as an upstream remote…

```bash
git remote add template https://github.com/Christian-Y-Wu/Webshop-Template
git fetch template
git merge template/main     # pull template improvements into a store
```

…and your per-store changes will rarely conflict, because they live in the
JSON layer.

## Customer accounts (when you need real ones)

Shoppers can browse, buy and check out **without** accounts — don't block
launch on this. The built-in account area is a working demo (per-browser,
no passwords stored). When you want real accounts, replace the internals of
`src/components/providers/auth-provider.tsx` with
[Auth.js](https://authjs.dev), [Clerk](https://clerk.com), Supabase Auth, or
your commerce platform's customer API — the UI already consumes the
provider's `user / login / register / logout` interface.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `/admin` says the studio isn't enabled | Add `ADMIN_PASSWORD=…` to `.env.local`, restart `npm run dev`. |
| Studio says "Read-only deploy" | You're on a deployed build. Edits happen locally via `npm run dev`, then commit + push. |
| Save rejected with a validation list | Fix the listed fields — the API refuses to write config that would break the site (e.g. featured product that doesn't exist). |
| Checkout button says demo mode | `STRIPE_SECRET_KEY` missing — Step 4. |
| Real product photo doesn't load | Add the image host to `remotePatterns` in `next.config.mjs`. |
| Build fails on content validation | Read the message — it names the file, the bad reference and a suggestion. |
