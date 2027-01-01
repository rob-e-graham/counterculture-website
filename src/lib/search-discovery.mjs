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
  if (item) return shorten([clean(item.displayTitle || item.title), clean(item.description)].filter(Boolean).join(" — "));
  if (artist) return shorten([clean(artist.displayName || artist.name),clean(artist.bio || artist.kind)].filter(Boolean).join(" — "));
  return pageDescriptions[route] || shorten(fallback);
}
function listedExactPrice(item) {
  const price = String(item.price || "");
  const exact = /^\d+(?:\.\d{1,2})?$/.test(price) && Number(price) > 0;
  const verified = Array.isArray(item.verifiedVisiblePrice) && item.verifiedVisiblePrice.length > 0 &&
    item.verifiedVisiblePrice.every(p=>String(p) === "A$" + Number(price).toFixed(2));
  return exact && verified ? Number(price) : null;
}
// Explicit identity types from the existing corroborated public registry. No inference
// from a display name, image, category or generic profileType. Uncertain types omitted.
const verifiedPersonSlugs=new Set(["dj-spinfx","dyzlexic","mc-wasp","mc-manaki","dj-hijack","ageusic","dj-tea-money","dj-lickweed","zero1","jangala","erney-d","subz","dj-pressed"]);
const verifiedOrganizationSlugs=new Set(["gutterhype","boom-boom-sound","stackpackers","pacenotes","nocturne-ravers"]);
export function artistSchema(artist, canonical) {
  if (!artist || !artist.bio || !artist.path || publicUrl(artist.path)!==canonical) return null;
  const type=verifiedPersonSlugs.has(artist.slug)?"Person":verifiedOrganizationSlugs.has(artist.slug)?"Organization":null;
  if(!type)return null;
  // Merchandise pictures are never identity photographs. No unconfirmed social sameAs,
  // dates, awards, contact details, legal names, or releases are asserted.
  return {"@context":"https://schema.org","@type":type,"@id":canonical+"#artist",name:clean(artist.displayName||artist.name),description:clean(artist.bio),url:canonical,mainEntityOfPage:canonical};
}
export function productSchema(item, canonical) {
  if (!item || item.conceptOnly || item.availability === "coming-soon") return null;
  const name = clean(item.displayTitle || item.title);
  const description = clean(item.description);
  if (!name || !description || !item.images?.length || !item.url) return null;
  const url = new URL(item.url);
  if (url.protocol !== "https:" || url.hostname !== "counterculture-store.square.site") return null;
  const images = [...new Set(item.images.map(i=>i.displayPath || i.path).filter(p=>typeof p === "string" && p.startsWith("/assets/")).map(publicUrl))];
  if (!images.length) return null;
  const schema = {"@context":"https://schema.org","@type":"Product","@id":canonical+"#product","name":name,description,image:images,url:canonical,"productID":String(item.id)};
  // The page uses a verified catalogue price snapshot. Do not assert stock, shipping,
  // returns, or ratings without a live source. Range pricing remains on the site only.
  const price = listedExactPrice(item);
  if (price !== null) schema.offers={"@type":"Offer","url":url.href,"priceCurrency":"AUD","price":price.toFixed(2),"seller":{"@type":"Organization","name":"Counterculture"}};
  return schema;
}
export function homeSchema() {
  return {"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":ORIGIN+"/#organization","name":"Counterculture","url":ORIGIN+"/","logo":publicUrl("/assets/counterweight-centre.png")},{"@type":"WebSite","@id":ORIGIN+"/#website","name":"Counterculture","url":ORIGIN+"/","publisher":{"@id":ORIGIN+"/#organization"}}]};
}
export function encodeSchema(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
export function sitemapXml(data, episodes) {
  const staticPaths = ["/","/about/","/shop/","/artists/","/collections/","/music/","/radio/","/events/","/discover/","/community/","/support/","/djs/","/episodes/","/zine/","/press/doc-scott-drumz-95/"];
  const products = data.products.filter(p=>!p.conceptOnly && p.availability !== "coming-soon" && p.url).map(p=>"/products/"+encodeURIComponent(String(p.id))+"/");
  const artists = data.artists.map(a=>a.path).filter(p=>/^\/(artists|djs|collections)\/[a-z0-9-]+\/$/.test(p));
  const archive = episodes.filter(e=>e.slug).map(e=>"/episodes/"+encodeURIComponent(e.slug)+"/");
  const esc = s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const urls = [...new Set([...staticPaths,...products,...artists,...archive])].map(p=>"<url><loc>"+esc(publicUrl(p))+"</loc></url>");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join("\n")+"\n</urlset>\n";
}

export function publicCatalogue(data) {
  const artists=data.artists.filter(a=>["artist","creator"].includes(a.profileType)&&/^\/(artists|djs|collections)\/[a-z0-9-]+\/$/.test(a.path)).map(a=>({name:clean(a.displayName||a.name),url:publicUrl(a.path),role:clean(a.category||a.kind),...(a.bio?{description:clean(a.bio)}:{})}));
  const products=data.products.filter(p=>!p.conceptOnly&&p.availability!=="coming-soon"&&p.url).map(p=>{
    const price=listedExactPrice(p), image=p.images?.[0], im=image?.displayPath||image?.path;
    return {id:String(p.id),name:clean(p.displayTitle||p.title),url:publicUrl("/products/"+encodeURIComponent(String(p.id))+"/"),description:clean(p.description),
      ...(typeof im==="string"&&im.startsWith("/assets/")?{image:{url:publicUrl(im),alt:clean((p.displayTitle||p.title)+" · "+(image.label||"Product photo"))}}:{}),
      ...(price!==null?{displayedPrice:{amount:price,currency:"AUD"}}:{})};
  });
  return {catalogue:"Counterculture",schemaVersion:1,canonical:ORIGIN+"/",note:"Public catalogue listing snapshot. Displayed AUD prices are not live stock, delivery or final checkout quotes. Confirm options, availability and charges on the individual product page. Direct digital music sales are not available yet.",productCount:products.length,artistCount:artists.length,products,artists};
}
export function publicIndexText(data) {
  const feed=publicCatalogue(data),line=s=>clean(s).replace(/[\[\]]/g,"");
  return ["# Counterculture","> Independent underground music, artist merchandise, radio and events from Melbourne and worldwide.","",feed.note,"","## Public pages","- [Shop]("+publicUrl("/shop/")+")","- [Artists and crews]("+publicUrl("/artists/")+")","- [Zine]("+publicUrl("/zine/")+")","- [Radio]("+publicUrl("/radio/")+")","- [Events]("+publicUrl("/events/")+")","- [Delivery and returns]("+publicUrl("/shop/delivery-returns/")+")","- [Terms of sale]("+publicUrl("/shop/terms/")+")","- [Public catalogue JSON]("+publicUrl("/catalogue.json")+")","","## Artist and crew pages",...feed.artists.map(a=>"- ["+line(a.name)+"]("+a.url+")"),"","## Merchandise",...feed.products.map(p=>"- ["+line(p.name)+"]("+p.url+")"),""].join("\n");
}
