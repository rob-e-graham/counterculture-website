// Server-side price list. The browser only sends variant IDs and quantities;
// every price comes from here, so a tampered cart can't change what is charged.
import catalog from "../../src/data/catalog.json";

export type Variant = { id: number; size: string; color: string; price: number; available: boolean };
export type Product = { id: number; slug: string; name: string; image: string; variants: Variant[] };

const products = catalog.products as Product[];
export const currency = (catalog.currency || "aud").toLowerCase();

const byVariant = new Map<number, { product: Product; variant: Variant }>();
for (const product of products) {
  for (const variant of product.variants) byVariant.set(variant.id, { product, variant });
}

export const findVariant = (id: number) => byVariant.get(id);

// Shipping, in cents. Matches the Square store today (docs/MERCH-AUTOMATION-CODEX-HANDOFF.md):
// A$15 under A$200, free from A$200.
export const SHIPPING_FLAT = 1500;
export const FREE_SHIPPING_FROM = 20000;
export const ALLOWED_COUNTRIES = ["AU"];
export const MAX_QTY_PER_LINE = 10;
export const MAX_LINES = 20;
