// Site-side view of the Printful catalog (src/data/catalog.json).
// On-site checkout only shows when PUBLIC_CHECKOUT=stripe is set for the build,
// so merging this changes nothing on the live site until it's switched on.
import catalog from "../data/catalog.json";

export type Variant = { id: number; size: string; color: string; price: number; available: boolean };
export type Product = { id: number; slug: string; name: string; image: string; variants: Variant[] };

export const checkoutOn = import.meta.env.PUBLIC_CHECKOUT === "stripe";

// Optional: limit on-site checkout to some artists while testing, e.g.
// PUBLIC_CHECKOUT_ARTISTS=dj-hijack,mc-manaki. Empty means every product.
const onlyArtists = String(import.meta.env.PUBLIC_CHECKOUT_ARTISTS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
export const products = catalog.products as Product[];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const byName = new Map(products.map((p) => [norm(p.name), p]));

/** The Printful product for a shop item, matched by name (Printful pushes the same names to Square). */
export const productFor = (name: string, artist?: string) => {
  if (!checkoutOn) return undefined;
  if (onlyArtists.length && !(artist && onlyArtists.includes(artist))) return undefined;
  return byName.get(norm(name));
};

export const formatPrice = (cents: number) => `A$${(cents / 100).toFixed(2).replace(/\.00$/, "")}`;

export const priceRange = (p: Product) => {
  const prices = p.variants.map((v) => v.price);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  return lo === hi ? formatPrice(lo) : `${formatPrice(lo)}–${formatPrice(hi)}`;
};
