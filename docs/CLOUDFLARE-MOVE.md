# Moving counterculture.vip to Cloudflare Pages

Decided 4 December 2026. Why: free to start, the same static build, and Pages
Functions (`functions/`) give us the server routes Stripe and Printful need.
Later it can grow into D1 (database), R2 (files) and Queues on the same
account.

The current site stays on GitHub Pages until step 4. Nothing goes down while
you set this up.

## 1. Create the Pages project (5 min) — done 4 Dec 2026

Project `counterculture-website` exists and deploys `main` to
https://counterculture-website.pages.dev. Every other branch gets a preview.

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git** → choose `rob-e-graham/counterculture-website`.
2. Project name: `counterculture-website`. Production branch: `main`.
3. Framework preset: **Astro**. Build command `npm run build`. Output
   directory `dist`. (These also come from `wrangler.toml`.)
4. Environment variable: `NODE_VERSION` = `22`.
5. Save and deploy. You get `counterculture-website.pages.dev` plus a preview link for
   every branch and pull request.

Check: `https://counterculture-website.pages.dev/api/health` shows
`{"ok":true,...}` and the site looks the same as counterculture.vip.

## 2. Add the domain to Cloudflare (10 min, the careful bit)

1. Dashboard → **Add a domain** → `counterculture.vip` → Free plan.
2. Cloudflare scans the existing GoDaddy records. **Compare them with GoDaddy's
   DNS page before continuing.** Keep every `MX`, `TXT` (SPF, DKIM, domain
   verification) and `_dmarc` record, or email on the domain stops working.
   The GitHub Pages `A` records and the `www` `CNAME` can be deleted; step 3
   replaces them.
3. Cloudflare gives you two nameservers. In GoDaddy → the domain → **DNS** →
   **Nameservers** → **Change** → enter Cloudflare's two. This can take a few
   minutes to a day; Cloudflare emails you when it's active.

## 3. Point the domain at Pages

Pages project → **Custom domains** → add `counterculture.vip`, then
`www.counterculture.vip`. Cloudflare creates the records and the HTTPS
certificate itself (this also fixes the old "HTTPS not enforced" problem).

## 4. Switch off GitHub Pages

Only after counterculture.vip loads from Cloudflare (check `/api/health`):

1. GitHub repo → Settings → Pages → unpublish / set source to none.
2. Ask Claude or Codex to retire `.github/workflows/deploy.yml` and point
   `daily-rebuild.yml` at a Cloudflare **deploy hook** (Pages project →
   Settings → Builds → Deploy hooks; store the hook URL as the GitHub secret
   `CF_DEPLOY_HOOK`). The sync workflows already commit to `main`, which
   Cloudflare builds automatically.
3. `public/CNAME` can then be deleted.

## Secrets (later, for Stripe and Printful)

Pages project → Settings → **Variables and secrets** → add as **Secret**
(encrypted): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`PRINTFUL_API_TOKEN`. Use Stripe **test** keys first. Never put these in the
repo, chat, Keytec run commands that get shared, or the browser.

## If something goes wrong

- Site down after the nameserver change: in Cloudflare DNS, check that the
  custom domain records exist (step 3). GitHub Pages still has the old build
  until step 4, so you can re-add the four GitHub `A` records to roll back.
- Email stopped: a mail record was missed in step 2. Copy it from GoDaddy's
  record list (screenshot it before switching).
