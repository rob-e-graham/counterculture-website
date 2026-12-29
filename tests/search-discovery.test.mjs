import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describePage, productSchema, sitemapXml, encodeSchema } from "../src/lib/search-discovery.mjs";
const D = JSON.parse(readFileSync(new URL("../src/data/redesign-public.json", import.meta.url), "utf8"));
test("public product markup matches verified price and real image, excludes concepts",()=>{
  for(const p of D.products) {
    const result=productSchema(p,"https://counterculture.vip/products/"+p.id+"/");
    if(p.conceptOnly || p.availability==="coming-soon") {assert.equal(result,null);continue;}
    assert.equal(result.name,p.title.replace(/\s+/g," ").trim());
    assert.ok(result.image.every(u=>u.startsWith("https://counterculture.vip/assets/")));
    if(result.offers){assert.ok(p.verifiedVisiblePrice.every(s=>s==="A$"+result.offers.price));assert.equal(result.offers.priceCurrency,"AUD");assert.equal(result.offers.availability,undefined);}
  }
});
test("sitemap contains only known public paths and excludes coming-soon products and private tools",()=>{
 const xml=sitemapXml(D,D.episodes);assert.ok(xml.includes("https://counterculture.vip/shop/"));assert.ok(!xml.match(/\/(crew|tools|dj-tools)\//));for(const p of D.products)if(p.conceptOnly||p.availability==="coming-soon")assert.ok(!xml.includes("/products/"+p.id+"/"));
 assert.equal(new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])).size,[...xml.matchAll(/<loc>/g)].length);
});
test("metadata stays concise; serialized JSON cannot close its script",()=>{for(const item of D.products)assert.ok(describePage({route:"product/"+item.id,item}).length<=155);assert.ok(!encodeSchema({name:"</script>"}).includes("<"));});
