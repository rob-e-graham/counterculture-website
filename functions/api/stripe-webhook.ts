// POST /api/stripe-webhook  (Stripe → us)
// On a paid checkout, create the Printful order. Safe to receive twice: the
// Printful external_id is derived from the Stripe session ID.
import { findVariant } from "../_lib/catalog";
import { verifyStripeSignature, sha256Hex } from "../_lib/stripe";
import { createOrderOnce } from "../_lib/printful";

type Env = {
  STRIPE_WEBHOOK_SECRET?: string;
  PRINTFUL_API_TOKEN?: string;
  PRINTFUL_STORE_ID?: string;
  PRINTFUL_CONFIRM?: string;
};

const ok = (msg = "ok") => new Response(msg, { status: 200 });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.STRIPE_WEBHOOK_SECRET) return new Response("Not configured", { status: 503 });

  const raw = await request.text();
  const valid = await verifyStripeSignature(raw, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
  if (!valid) return new Response("Bad signature", { status: 400 });

  const event = JSON.parse(raw);
  const types = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
  if (!types.includes(event.type)) return ok("ignored");

  const session = event.data.object;
  if (session.payment_status !== "paid") return ok("not paid yet");

  if (!env.PRINTFUL_API_TOKEN) {
    // Paid but no Printful token: fail loudly so Stripe retries and the
    // dashboard shows the failure, rather than silently dropping an order.
    console.error(`Paid session ${session.id} but PRINTFUL_API_TOKEN is not set`);
    return new Response("Printful not configured", { status: 500 });
  }

  const items = String(session.metadata?.cart || "")
    .split(",")
    .filter(Boolean)
    .map((pair) => {
      const [id, qty] = pair.split(":").map(Number);
      const found = findVariant(id);
      return found && qty > 0
        ? { sync_variant_id: id, quantity: qty, retail_price: (found.variant.price / 100).toFixed(2) }
        : null;
    });
  if (!items.length || items.some((i) => i === null)) {
    console.error(`Session ${session.id}: cart metadata doesn't match the catalog: ${session.metadata?.cart}`);
    return new Response("Unknown items", { status: 500 });
  }

  // Newer Stripe API versions move shipping under collected_information.
  const ship = session.collected_information?.shipping_details ?? session.shipping_details;
  const addr = ship?.address;
  if (!addr) {
    console.error(`Session ${session.id}: no shipping address`);
    return new Response("No address", { status: 500 });
  }

  const externalId = (await sha256Hex(session.id)).slice(0, 32);
  try {
    const { created, order } = await createOrderOnce(
      env.PRINTFUL_API_TOKEN,
      env.PRINTFUL_STORE_ID || "12876367",
      externalId,
      {
        name: ship.name || session.customer_details?.name || "Customer",
        address1: addr.line1,
        address2: addr.line2 || undefined,
        city: addr.city,
        state_code: addr.state || undefined,
        country_code: addr.country,
        zip: addr.postal_code,
        email: session.customer_details?.email || undefined,
        phone: session.customer_details?.phone || undefined
      },
      items as any,
      env.PRINTFUL_CONFIRM === "true"
    );
    console.log(`Session ${session.id} → Printful order ${order?.id} (${created ? "created" : "already existed"})`);
    return ok();
  } catch (err) {
    console.error(`Session ${session.id}: ${String(err)}`);
    return new Response("Printful error", { status: 500 });
  }
};
