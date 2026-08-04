# ✅ Launch Checklist

The printable version of **/admin/launch** (which computes most of these
automatically — prefer working there). Details for every item are in the
[Setup Guide](SETUP-GUIDE.md).

## Brand & content

- [ ] Store name and tagline set (not the AURA demo branding)
- [ ] Real support email, phone and address
- [ ] Announcement bar messages match your actual offers
- [ ] Policy pages rewritten (shipping, returns, privacy, terms — `src/lib/data/pages.ts`)
- [ ] Trust numbers (rating / review count) are honest — real or zeroed
- [ ] Demo blog posts, reviews and testimonials replaced or removed

## Products

- [ ] At least one product of your own (Admin Studio → Products)
- [ ] Demo catalogue hidden (Store settings → Catalogue)
- [ ] Featured product is yours (single mode homepage hero)
- [ ] Real product photos on every product
- [ ] Prices, stock levels and sizes/colours correct

## Payments

- [ ] Provider chosen in the studio (Stripe / PayPal / Mollie / payment link / bank transfer)
- [ ] That provider's keys set — the studio says which are missing
- [ ] Test order placed end-to-end (Stripe `4242 4242 4242 4242`, PayPal sandbox buyer, Mollie "paid")
- [ ] Flat shipping rate and estimated tax % match what you actually charge
- [ ] Discount codes reviewed (WELCOME10 / FREESHIP ship enabled)
- [ ] Live keys set in the host's env vars on launch day — never committed

## Shop assistant

- [ ] Chat widget decision made (on with Claude, on with FAQ answers, or off)
- [ ] FAQ and policy pages are yours — the assistant repeats them verbatim
- [ ] Asked it three real customer questions and checked it hands off instead of guessing
- [ ] `ANTHROPIC_API_KEY` set in the host's env vars (only if you want AI answers live)

## Customer messages

- [ ] `RESEND_API_KEY` + `CONTACT_TO_EMAIL` set, and/or `NOTIFY_WEBHOOK_URL`
- [ ] Test message sent from the live contact form and received
- [ ] Reply from your inbox goes back to the customer (check `Reply-To`)
- [ ] Newsletter sign-ups land somewhere you'll actually use them

> Without a channel configured, submissions are logged server-side only —
> the form looks like it worked and the message is lost.

## SEO & social

- [ ] Custom domain attached; `NEXT_PUBLIC_SITE_URL` set
- [ ] Social profile links point at your real accounts
- [ ] Share preview checked (OG card renders your brand)
- [ ] Domain verified in Google Search Console, `/sitemap.xml` submitted
- [ ] Analytics provider chosen and its ID pasted in (Admin → Analytics & privacy)
- [ ] First visits confirmed in the analytics dashboard
- [ ] Cookie banner left on if you sell into the EU/UK
- [ ] Privacy policy link in the banner points at a page you've actually written

## Security & go-live

- [ ] `ADMIN_PASSWORD` is 12+ characters (or unset in production)
- [ ] `.env.local` never committed; secrets only in host env vars
- [ ] Site served over HTTPS (padlock on your domain)
- [ ] `store-settings.json` + `custom-products.json` committed
- [ ] Lighthouse run on the deployed homepage (aim ≥ 90 across the board)
- [ ] Read [SECURITY.md](../SECURITY.md) — know the two documented limitations
