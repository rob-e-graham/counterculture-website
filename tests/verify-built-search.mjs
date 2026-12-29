import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";

const dist = resolve("dist");
const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
const robots = readFileSync(join(dist, "robots.txt"), "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => x[1]);
assert.ok(locations.length > 10, "Expected a populated sitemap");
assert.equal(new Set(locations).size, locations.length, "Duplicate URLs");
assert.match(robots, /User-agent: OAI-SearchBot[\s\S]*?Disallow: \/tools\//);
assert.match(robots, /Sitemap: https:\/\/counterculture\.vip\/sitemap\.xml/);
let productPages=0;
for (const href of locations) {
  const url = new URL(href);
  assert.equal(url.origin, "https://counterculture.vip");
  assert.ok(!/^\/(crew|tools|dj-tools)(\/|$)/.test(url.pathname), "Private route in sitemap: "+href);
  const path = decodeURIComponent(url.pathname).replace(/^\//,"");
  const options = [join(dist,path,"index.html"),join(dist,path.replace(/\/$/,"")+".html")];
  const file = options.find(existsSync);
  assert.ok(file, "Sitemap URL does not match built file: "+href);
  const html=readFileSync(file,"utf8");
  assert.ok(!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html), "Noindex in sitemap: "+href);
  if(url.pathname.startsWith("/products/")) {
    const schema=[...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)].map(x => JSON.parse(x[1]));
    const product=schema.find(s=>s["@type"]==="Product");
    assert.ok(product, "Product JSON-LD missing: "+href);
    assert.equal(product.url,href);
    assert.ok(product.image?.length);
    if(product.offers) {
      assert.equal(product.offers.priceCurrency,"AUD");
      assert.equal(product.offers.availability,undefined);
    }
    productPages++;
  }
}
assert.ok(productPages>0,"No product pages checked");
console.log(`Checked ${locations.length} generated sitemap URLs, ${productPages} product pages and crawler rules.`);
