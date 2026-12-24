import { djs } from "./djs";
import { catalogueProducts, type CatalogueEntry } from "./catalogue";

export type Profile = {
  schema: "counterculture.profile/1";
  status: "approved";
  kind: "artist" | "client";
  slug: string;
  title: string;
  category?: string;
  location?: string;
  tagline?: string;
  about?: string;
  links?: { label: string; url: string }[];
};

const sources = import.meta.glob<{ default: unknown }>("./profiles/*.json", { eager: true });
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function validPublicLink(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && !u.port &&
      u.hostname.includes(".") && !/^\d/.test(u.hostname) &&
      !/(?:^|\.)(?:localhost|local|internal|test|example|invalid)$/.test(u.hostname) &&
      !["drive.google.com", "docs.google.com"].includes(u.hostname);
  } catch { return false; }
}

export const profiles: Profile[] = [];
const routes = new Set<string>();
const residentSlugs = new Set(djs.map((dj) => dj.slug));
for (const { default: source } of Object.values(sources)) {
  for (const record of Array.isArray(source) ? source : [source]) {
    if (record?.status !== "approved") throw new Error("Only approved public records belong under src/data/profiles.");
    const { schema, status, kind, slug, title, category, location, tagline, about, links } = record;
    if (schema !== "counterculture.profile/1" || !["artist", "client"].includes(kind) ||
        typeof slug !== "string" || slug.length > 80 || !slugPattern.test(slug) ||
        typeof title !== "string" || !title.trim() ||
        [category, location, tagline, about].some((text) => text !== undefined && typeof text !== "string") ||
        (links !== undefined && (!Array.isArray(links) || links.some((link) =>
          typeof link?.label !== "string" || typeof link?.url !== "string" || !validPublicLink(link.url))))) {
      throw new Error("An approved profile has invalid public fields.");
    }
    const key = kind + "/" + slug;
    if (routes.has(key)) throw new Error("Duplicate approved profile: " + key);
    routes.add(key);
    profiles.push({ schema, status, kind, slug, title, category, location, tagline, about, links });
  }
}
export const isResidentProfile = (slug: string) => residentSlugs.has(slug);
export const approvedResidentProfile = (slug: string) =>
  profiles.find((p) => p.kind === "artist" && p.slug === slug);

export function profilePath(kind: "artist" | "client" | "resident", slug: string) {
  return `/${(kind === "resident" || (kind === "artist" && isResidentProfile(slug))) ? "djs" : `${kind}s`}/${slug}/`;
}

export type Product = {
  id: string;
  owner: { kind: "artist" | "client" | "resident"; slug: string };
  title: string;
  image: string;
  description: string;
  priceAud: number;
  squareUrl: string;
  catalogue?: CatalogueEntry;
};

const square = "https://counterculture-store.square.site/product/";
export const products: Product[] = [
  ...catalogueProducts.map((entry): Product => ({
    id: entry.id, owner: {kind: entry.artistKind, slug: entry.artistSlug},
    title: entry.title, image: entry.colours[0].mockups.front.path, description: entry.description,
    priceAud: entry.priceAud, squareUrl: entry.squareUrl, catalogue: entry
  })),
];
const ids = new Set<string>();
for (const product of products) {
  const { kind, slug } = product.owner;
  const exists = kind === "resident" ? isResidentProfile(slug) : routes.has(kind + "/" + slug);
  if (!exists || ids.has(product.id) || !slugPattern.test(product.id) || !product.squareUrl.startsWith(square)) {
    throw new Error("Invalid curated product: " + product.id);
  }
  ids.add(product.id);
}
export const productAnchor = (id: string) => `merch-${id}`;
export const productPath = (p: Product) => profilePath(p.owner.kind, p.owner.slug) + "#" + productAnchor(p.id);
export const productsFor = (kind: Product["owner"]["kind"], slug: string) =>
  products.filter((p) => profilePath(p.owner.kind, p.owner.slug) === profilePath(kind, slug));
export const price = (aud: number) =>
  new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "symbol" }).format(aud) + " AUD";
