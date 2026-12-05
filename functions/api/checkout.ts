// POST /api/checkout  { items: [{ variantId: number, qty: number }] }
// → { url } for Stripe Checkout. Prices come from the server catalog only.
import { findVariant, currency, SHIPPING_FLAT, FREE_SHIPPING_FROM, ALLOWED_COUNTRIES, MAX_QTY_PER_LINE, MAX_LINES } from "../_lib/catalog";
import { stripePost } from "../_lib/stripe";

type Env = { STRIPE_SECRET_KEY?: string; STRIPE_SECRET_KEY_2?: string };

// STRIPE_SECRET_KEY_2 wins: the Preview environment holds the real test key
// under that name (an older STRIPE_SECRET_KEY entry held the wrong value).
const stripeKey = (env: Env) => env.STRIPE_SECRET_KEY_2 || env.STRIPE_SECRET_KEY;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const key = stripeKey(env);
  if (!key) return json({ error: "Checkout isn't switched on yet." }, 503);
  if (!key.startsWith("sk_test_") && !key.startsWith("sk_live_") && !key.startsWith("rk_")) {
    console.error("Stripe key has the wrong format (not sk_/rk_). Check the Cloudflare secret.");
    return json({ error: "Checkout isn't set up correctly yet." }, 503);
  }

  // Same-origin only: stops other sites from creating sessions through us.
  const origin = new URL(request.url).origin;
  const from = request.headers.get("origin");
  if (from && from !== origin) return json({ error: "Bad origin" }, 403);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  const raw = Array.isArray(body?.items) ? body.items.slice(0, MAX_LINES) : [];

  // Merge duplicates and validate against the catalog.
  const qtyById = new Map<number, number>();
  for (const it of raw) {
    const id = Number(it?.variantId);
    const qty = Math.floor(Number(it?.qty));
    if (!Number.isInteger(id) || !(qty > 0)) continue;
    qtyById.set(id, Math.min(MAX_QTY_PER_LINE, (qtyById.get(id) ?? 0) + qty));
  }

  const lines = [];
  for (const [id, qty] of qtyById) {
    const found = findVariant(id);
    if (!found || !found.variant.available) return json({ error: "Something in your cart is no longer available." }, 409);
    lines.push({ ...found, qty });
  }
  if (!lines.length) return json({ error: "Your cart is empty." }, 400);

  const subtotal = lines.reduce((n, l) => n + l.variant.price * l.qty, 0);
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT;

  const params: Record<string, string | number> = {
    mode: "payment",
    success_url: `${origin}/thanks?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/cart`,
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": shipping,
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": currency,
    "shipping_options[0][shipping_rate_data][display_name]": shipping ? "Standard shipping" : "Free shipping",
    "phone_number_collection[enabled]": "true",
    // The cart, for the webhook. "variantId:qty" pairs; well under Stripe's 500-character limit.
    "metadata[cart]": lines.map((l) => `${l.variant.id}:${l.qty}`).join(",")
  };
  ALLOWED_COUNTRIES.forEach((c, i) => (params[`shipping_address_collection[allowed_countries][${i}]`] = c));
  lines.forEach((l, i) => {
    const p = `line_items[${i}]`;
    const detail = [l.variant.color, l.variant.size].filter(Boolean).join(" / ");
    params[`${p}[quantity]`] = l.qty;
    params[`${p}[price_data][currency]`] = currency;
    params[`${p}[price_data][unit_amount]`] = l.variant.price;
    params[`${p}[price_data][product_data][name]`] = detail ? `${l.product.name} (${detail})` : l.product.name;
    if (l.product.image.startsWith("https://")) params[`${p}[price_data][product_data][images][0]`] = l.product.image;
  });

  try {
    const session = await stripePost(key, "/checkout/sessions", params);
    return json({ url: session.url });
  } catch (err) {
    console.error(String(err));
    return json({ error: "Couldn't start checkout. Please try again." }, 502);
  }
};
