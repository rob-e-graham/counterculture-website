const ORIGIN = "https://counterculture.vip";
const publicUrl = path => new URL(path, ORIGIN).href;
const clean = value => String(value || "").replace(/\s+/g, " ").trim();
export function shorten(value, limit = 155) {
  const text = clean(value);
  if (text.length <= limit) return text;
  const clipped = text.slice(0, limit - 1);
  const lastSpace = clipped.lastIndexOf(" ");
  return (lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped) + "…";
}
const pageDescriptions = {
  home: "Discover independent jungle, drum and bass, UK garage and bass music, artist merchandise, radio and underground events from Melbourne and worldwide.",
  shop: "Shop independent jungle and drum and bass artist merchandise: tees, hoodies, sweatshirts and more. See product designs, prices and purchase links.",
  artists: "Meet independent DJs, producers, MCs and sound systems. Explore artist profiles, official music and mixes, and merchandise collections.",
  collections: "Explore Counterculture merchandise collections from independent artists, sound systems, crews and underground music communities.",
  radio: "Listen to Counterculture Radio and the official KISS FM Mixcloud archive of independent jungle, drum and bass, UK garage and bass music.",
  events: "Discover underground jungle, drum and bass, UK garage and bass music events, with links to event organisers and official information.",
  music: "Discover independent underground artists and official music and mixes. Direct digital music checkout is not yet available.",
};
export function describePage({route, item, artist, fallback}) {
  if (item) return shorten([clean(item.title), clean(item.description)].filter(Boolean).join(" — "));
  if (artist) return shorten([clean(artist.displayName || artist.name),clean(artist.bio || artist.kind)].filter(Boolean).join(" — "));
  return pageDescriptions[route] || shorten(fallback);
}
export function productSchema(item, canonical) {
  if (!item || item.conceptOnly || item.availability === "coming-soon") return null;
  const name = clean(item.title);
  const description = clean(item.description);
  if (!name || !description || !item.images?.length || !item.url) return null;
  const url = new URL(item.url);
  if (url.protocol !== "https:" || url.hostname !== "counterculture-store.square.site") return null;
  const images = [...new Set(item.images.map(i=>i.displayPath || i.path).filter(p=>typeof p === "string" && p.startsWith("/assets/")).map(publicUrl))];
  if (!images.length) return null;
  const schema = {"@context":"https://schema.org","@type":"Product","name":name,description,image:images,url:canonical,"sku":String(item.id)};
  // The page uses a verified catalogue price snapshot. Do not assert stock, shipping,
  // returns, or ratings without a live source. Range pricing remains on the site only.
  const price = String(item.price || "");
  const exact = /^\d+(?:\.\d{1,2})?$/.test(price) && Number(price) > 0;
  const verified = Array.isArray(item.verifiedVisiblePrice) && item.verifiedVisiblePrice.length > 0 &&
    item.verifiedVisiblePrice.every(p=>String(p) === "A$" + Number(price).toFixed(2));
  if (exact && verified) schema.offers={"@type":"Offer","url":url.href,"priceCurrency":"AUD","price":Number(price).toFixed(2),"seller":{"@type":"Organization","name":"Counterculture"}};
  return schema;
}
export function homeSchema() {
  return {"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":ORIGIN+"/#organization","name":"Counterculture","url":ORIGIN+"/","logo":publicUrl("/assets/counterweight-centre.png")},{"@type":"WebSite","@id":ORIGIN+"/#website","name":"Counterculture","url":ORIGIN+"/","publisher":{"@id":ORIGIN+"/#organization"}}]};
}
export function encodeSchema(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
export function sitemapXml(data, episodes) {
  const staticPaths = ["/","/about/","/shop/","/artists/","/collections/","/music/","/radio/","/events/","/discover/","/community/","/support/","/djs/","/episodes/","/shop/terms/","/shop/privacy/","/shop/delivery-returns/"];
  const products = data.products.filter(p=>!p.conceptOnly && p.availability !== "coming-soon" && p.url).map(p=>"/products/"+encodeURIComponent(String(p.id))+"/");
  const artists = data.artists.map(a=>a.path).filter(p=>/^\/(artists|djs|collections)\/[a-z0-9-]+\/$/.test(p));
  const archive = episodes.filter(e=>e.slug).map(e=>"/episodes/"+encodeURIComponent(e.slug)+"/");
  const esc = s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const urls = [...new Set([...staticPaths,...products,...artists,...archive])].map(p=>"<url><loc>"+esc(publicUrl(p))+"</loc></url>");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join("\n")+"\n</urlset>\n";
}
