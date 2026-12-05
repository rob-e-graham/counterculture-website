// Cloudflare Pages Function: GET /api/health
// Proves server routes work on Cloudflare before Stripe and Printful are added.
// No secrets, no data: it only says the function layer is up.
export const onRequestGet = () =>
  new Response(JSON.stringify({ ok: true, service: "counterculture-api" }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
