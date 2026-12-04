#!/usr/bin/env node
// Pull the products on sale from Printful and write src/data/catalog.json.
// Printful is the source of truth for what can be sold on the site, its sizes,
// colours and retail prices. Nothing here is invented.
//
// Run: PRINTFUL_API_TOKEN=... npm run sync:catalog
// The token is read from the environment only. Never commit it.
//
// Optional: PRINTFUL_STORE_ID (defaults to the Counterculture store).

import { writeFile } from "node:fs/promises";

const TOKEN = process.env.PRINTFUL_API_TOKEN;
const STORE_ID = process.env.PRINTFUL_STORE_ID || "12876367";
const OUT = new URL("../src/data/catalog.json", import.meta.url);

if (!TOKEN) {
  console.error("PRINTFUL_API_TOKEN is not set. Nothing synced.");
  process.exit(1);
}

const api = async (path) => {
  const res = await fetch(`https://api.printful.com${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, "X-PF-Store-Id": STORE_ID }
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Printful ${path} → ${res.status}: ${body?.error?.message ?? body?.result ?? "error"}`);
  return body;
};

const slugify = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const toCents = (price) => {
  const n = Number(price);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
};

const list = [];
for (let offset = 0; ; offset += 100) {
  const page = await api(`/store/products?limit=100&offset=${offset}`);
  list.push(...page.result);
  if (list.length >= (page.paging?.total ?? 0) || page.result.length === 0) break;
}

const products = [];
const currencies = new Set();
for (const item of list) {
  if (item.is_ignored) continue;
  const { result } = await api(`/store/products/${item.id}`);
  const variants = (result.sync_variants || [])
    .filter((v) => !v.is_ignored && v.synced !== false)
    .map((v) => {
      currencies.add((v.currency || "").toLowerCase());
      return {
        id: v.id,
        size: v.size || "",
        color: v.color || "",
        price: toCents(v.retail_price),
        available: v.availability_status ? v.availability_status === "active" : true
      };
    })
    .filter((v) => v.price !== null);
  if (!variants.length) continue;
  const preview = result.sync_variants?.[0]?.files?.find((f) => f.type === "preview")?.preview_url;
  products.push({
    id: result.sync_product.id,
    slug: slugify(result.sync_product.name),
    name: result.sync_product.name,
    image: preview || result.sync_product.thumbnail_url || "",
    variants
  });
}

if (currencies.size > 1) {
  console.error(`Mixed currencies in Printful prices: ${[...currencies].join(", ")}. Not writing.`);
  process.exit(1);
}

const data = {
  generatedAt: new Date().toISOString(),
  currency: [...currencies][0] || "aud",
  products: products.sort((a, b) => a.name.localeCompare(b.name))
};
await writeFile(OUT, JSON.stringify(data, null, 2) + "\n");
console.log(`Wrote ${products.length} products (${products.reduce((n, p) => n + p.variants.length, 0)} variants).`);
