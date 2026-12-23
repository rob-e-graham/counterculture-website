// Printful order API. Orders are created as drafts unless PRINTFUL_CONFIRM is "true".

export type Recipient = {
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state_code?: string;
  country_code: string;
  zip: string;
  email?: string;
  phone?: string;
};

export type OrderItem = { sync_variant_id: number; quantity: number; retail_price: string };

const call = async (token: string, storeId: string, path: string, init: RequestInit = {}) => {
  const res = await fetch(`https://api.printful.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "X-PF-Store-Id": storeId,
      "Content-Type": "application/json",
      ...(init.headers || {})
    }
  });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

// external_id makes the order idempotent: a repeated webhook finds the existing
// order instead of creating a second one.
export async function createOrderOnce(
  token: string,
  storeId: string,
  externalId: string,
  recipient: Recipient,
  items: OrderItem[],
  confirm: boolean
) {
  const existing = await call(token, storeId, `/orders/@${encodeURIComponent(externalId)}`);
  if (existing.status === 200) return { created: false, order: existing.json.result };

  const created = await call(token, storeId, `/orders?confirm=${confirm ? "true" : "false"}`, {
    method: "POST",
    body: JSON.stringify({ external_id: externalId, recipient, items })
  });
  if (created.status >= 300) {
    throw new Error(`Printful order ${created.status}: ${created.json?.error?.message ?? created.json?.result ?? "error"}`);
  }
  return { created: true, order: created.json.result };
}
