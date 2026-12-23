# Stripe checkout + Printful: plan

Written 4 December 2026. Owner: Rob. For Codex and Claude.

This replaces the "checkout is always Square" rule in
`MERCH-AUTOMATION-CODEX-HANDOFF.md` once Rob signs off the steps below. Until
then Square stays the live checkout and nothing here changes it.

## Built (4 Dec 2026, branch `claude/keen-brown-56z72q`)

| File | What it does |
| --- | --- |
| `tools/sync-printful.mjs`, `npm run sync:catalog`, `.github/workflows/sync-catalog.yml` | Pulls products, sizes and retail prices from Printful into `src/data/catalog.json` (empty until first run). |
| `functions/api/checkout.ts` | Validates the cart against the catalog, prices it server-side, adds shipping (A$15, free from A$200, AU only), creates a Stripe Checkout Session. Same-origin only. |
| `functions/api/stripe-webhook.ts` | Verifies the Stripe signature (5-minute window), and on a paid session creates the Printful order. `external_id` = first 32 hex of SHA-256(session ID), checked first, so retries never double-order. Draft unless `PRINTFUL_CONFIRM=true`. Fails with 500 (Stripe retries) if Printful is missing or errors. |
| `src/pages/cart.astro`, `thanks.astro`, `components/BuyBox.astro`, `CartScript.astro`, `lib/catalog.ts` | Cart in the browser (IDs and quantities only), Add to cart on shop and artist pages for products found in the catalog (matched by name). |

**Off by default.** Buy buttons stay on Square unless the build has
`PUBLIC_CHECKOUT=stripe`. Merging changes nothing for customers.

Tested with Stripe and Printful mocked: empty, unknown, sold-out and
cross-origin carts refused; duplicate lines merged; free shipping from A$200;
bad, stale and tampered signatures refused; first paid event makes one draft
order, the retry makes none; missing Printful token returns 500.

### Switch-on checklist (Cloudflare Pages → Settings → Variables and secrets)

1. Preview environment first. Branch previews switch checkout on by
   themselves (`CF_PAGES_BRANCH` ≠ `main`) for the test artists in
   `src/lib/catalog.ts` (SpinFX, Hijack, Manaki; add Ophelia when ready).
   Plain vars live in `wrangler.toml` (the dashboard only takes secrets).
   Add Preview secrets
   secrets `STRIPE_SECRET_KEY` (sk_test_…), `PRINTFUL_API_TOKEN`.
2. Run the catalog sync (GitHub secret `PRINTFUL_API_TOKEN`, then Actions →
   Sync catalog from Printful → Run).
3. Stripe (test mode) → Developers → Webhooks → Add endpoint
   `https://<preview or live domain>/api/stripe-webhook`, events
   `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
   Copy its signing secret into the secret `STRIPE_WEBHOOK_SECRET`.
4. Test card 4242 4242 4242 4242 → a **draft** appears in Printful. Delete it.
5. Live: restricted live key (Checkout Sessions write), live webhook,
   `PRINTFUL_CONFIRM=true`, `PUBLIC_CHECKOUT=stripe` on production. Then make
   sure the Printful ↔ Square integration can't also fulfil site orders.

Not built yet: order ledger and artist royalty records (D1), tracking emails
via the Printful webhook, refunds handling.

## Today

- Printful already fulfils Square orders automatically (Printful Square store
  `12876367`, AUD). Square is the checkout.
- The site is static on GitHub Pages. It can't hold secret keys or receive
  webhooks, so Stripe needs a small server part.

## Decided

- Stripe: Rob's personal Stripe account. Not YouGig's, and no shared
  accounts or code with YouGig for payments.
- Hosting: Cloudflare Pages with Pages Functions (option 1 below). Move
  steps in `docs/CLOUDFLARE-MOVE.md`.

## Target

Customer buys on counterculture.vip → Stripe Checkout → paid → Printful order
created by API → Printful ships → tracking emailed. Artist share recorded per
unit in a ledger (A$5 royalty per completed, unrefunded unit for collabs, as now).
Later: artists paid out by Stripe Connect (see the platform brief).

## Pieces

| Piece | Where |
| --- | --- |
| Product + variant list (name, sizes, colours, price, Printful sync variant ID, artist) | Generated `src/data/catalog-data.ts` from the Printful API by a sync script, same pattern as `tools/sync-episodes.mjs`. |
| Cart + "Buy" buttons | Static site, small client script. Prices shown are display only. |
| `POST /api/checkout` | Server function. Looks up prices server-side (never trusts the browser), creates a Stripe Checkout Session with shipping address collection (AU + listed countries), shipping rates and `metadata` holding the cart's variant IDs. |
| `POST /api/stripe-webhook` | Server function. Verifies the Stripe signature, handles `checkout.session.completed` once (idempotency key = session ID), creates the Printful order with `external_id` = session ID so a retry can't double-order, confirms it, writes ledger rows. |
| `POST /api/printful-webhook` | Server function. `package_shipped` → email tracking to the customer; `order_failed`/`order_canceled` → alert Rob. |
| Ledger + order store | Start with Cloudflare D1 (or Supabase per the platform brief). Append-only rows. |
| Secrets | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PRINTFUL_API_TOKEN` (scoped to the store). Set in the host's encrypted settings only. Never in the repo, chat or the browser. |

## Hosting decision (needed first)

GitHub Pages can't run the three server functions. Options:

1. **Move the site to Cloudflare Pages** (recommended). Same build
   (`npm run build`, output `dist`), adds Pages Functions for `/api/*`, free tier.
   Needs the counterculture.vip DNS pointed at Cloudflare (currently GoDaddy →
   GitHub Pages). The sync workflows keep working; `deploy.yml` is replaced by
   Cloudflare's Git integration.
2. Keep GitHub Pages and run the functions as a separate Cloudflare Worker on
   `api.counterculture.vip`. More moving parts.

## Order of work (each step gated)

1. Rob: choose hosting; use **Rob's personal Stripe account** in **test mode**
   (decided 4 Dec 2026; this is not a YouGig project and shares nothing with
   YouGig's Stripe); create a Printful API token for store `12876367`.
2. Catalog sync from Printful → `catalog-data.ts`. Shop and artist pages show
   real prices and sizes. Buy links still go to Square. *Gate: prices match
   Square.*
3. Server functions in Stripe test mode, Printful orders created as **drafts**
   (`confirm=false`). *Gate: test card → correct Printful draft, duplicate
   webhook makes no second order, refund recorded.*
4. One real order end to end with Printful confirm on. *Gate: it arrives,
   tracking email sent, ledger reconciles with Stripe payout.*
5. Switch Buy buttons from Square to Stripe. Keep Square live in parallel for
   two weeks, then decide whether to retire it. Check the Printful Square
   integration won't also fulfil anything sold on the site.

## Open questions for Rob

- Shipping: same as now (A$15 under A$200, free from A$200)? Countries?
- GST: still not registered?
- Who answers refund/returns emails?

## Artist fees (founding artists; settled 23 Dec 2026, matches the artist onboarding pack)

- Digital music and art: 0% COUNTERCULTURE commission. Artist pays only the Stripe card fee.
- Hosting: 5GB free per artist (launch offer). One optional upgrade: 50GB total for A$5/month, opt-in only. Suggest taking it from sales payouts rather than a separate card charge.
- Physical products: 50/50 profit split. Profit = item revenue + shipping collected, less sales tax, production, actual postage and packaging, transaction fees and refunds. Costs counted once; other expenses need the artist's prior agreement.
- Dubplates and cassettes: interest-only until production is confirmed.
- First merch design setup free (printing and postage separate).
- (History: 16 Dec 5% on physical; 21 Dec 50/50 and free digital to 5GB; 23 Dec storage upgrade settled.)
- Payouts to artists via Stripe Connect (to build). Replaces the old A$5-per-unit royalty for artist-owned products.
- Artist pack PDF: `docs/artist-pack/COUNTERCULTURE-artist-onboarding-pack2.pdf` (team version, replaces the green PDF; Drive copy link-shared).
