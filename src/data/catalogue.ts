import source from "./catalogue-public.json";
type Mockup = { path: string };
export type CatalogueEntry = {
  schema: "counterculture.public-catalogue/1";
  id: string; artistSlug: string; artistKind: "artist" | "client" | "resident";
  title: string; description: string; priceAud: number; currency: "AUD";
  squareItemId: string; squareUrl: string; availability: "listed-on-square";
  checkoutProvider: "square"; verifiedAt: string; garment: string;
  colours: { colour: string; sizes: string[]; mockups: { front: Mockup; back: Mockup } }[];
};
const allowedKeys = new Set(["schema","id","artistSlug","artistKind","title","description","priceAud","currency","squareItemId","squareUrl","availability","checkoutProvider","verifiedAt","garment","colours"]);
const sizeOrder = ["XS","S","M","L","XL","2XL","3XL","4XL","5XL"];
export function validateCatalogue(input: unknown): CatalogueEntry[] {
 if(!Array.isArray(input))throw new Error("Catalogue must be an array");
 const ids=new Set(),square=new Set(),slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 for(const p of input){
  if(!p||Object.keys(p).some(k=>!allowedKeys.has(k))||p.schema!=="counterculture.public-catalogue/1"||
   !slug.test(p.id)||!slug.test(p.artistSlug)||!["artist","client","resident"].includes(p.artistKind)||
   typeof p.title!=="string"||!p.title.trim()||typeof p.description!=="string"||!p.description.trim()||
   typeof p.garment!=="string"||!p.garment.trim()||p.currency!=="AUD"||!Number.isFinite(p.priceAud)||p.priceAud<=0||
   p.checkoutProvider!=="square"||p.availability!=="listed-on-square"||!/^\d{4}-\d{2}-\d{2}$/.test(p.verifiedAt)||
   typeof p.squareItemId!=="string"||! /^[A-Z0-9]+$/.test(p.squareItemId)||ids.has(p.id)||square.has(p.squareItemId)) throw new Error("Invalid public catalogue entry "+p?.id);
  const url=new URL(p.squareUrl);
  if(url.origin!=="https://counterculture-store.square.site"||url.username||url.password||url.search||url.hash||
   !/^\/product\/[a-z0-9-]+\/[A-Z0-9]+$/.test(url.pathname)||!url.pathname.endsWith("/"+p.squareItemId))throw new Error("Invalid Square URL "+p.id);
  if(!Array.isArray(p.colours)||!p.colours.length)throw new Error("Missing colourways "+p.id);
  const colours=new Set();
  for(const c of p.colours){
   if(!c||Object.keys(c).some(k=>!["colour","sizes","mockups"].includes(k))||typeof c.colour!=="string"||!c.colour.trim()||
    colours.has(c.colour)||!Array.isArray(c.sizes)||!c.sizes.length||new Set(c.sizes).size!==c.sizes.length||
    c.sizes.some((s:string)=>!sizeOrder.includes(s)))throw new Error("Invalid variant list "+p.id);
   if(!c.mockups||Object.keys(c.mockups).some(k=>!["front","back"].includes(k)))throw new Error("Invalid mockup set "+p.id);
   for(const side of ["front","back"] as const){
    const img=c.mockups[side];
    if(!img||Object.keys(img).some(k=>k!=="path")||!/^\/assets\/shop\/[a-z0-9/_-]+\.(png|jpg|webp)$/.test(img.path))throw new Error("Invalid public mockup "+p.id);
   }
   if(c.mockups.front.path===c.mockups.back.path)throw new Error("Missing distinct back view "+p.id);
   colours.add(c.colour);
  }
  ids.add(p.id);square.add(p.squareItemId)
 }
 return input as CatalogueEntry[];
}
export const catalogueProducts=validateCatalogue(source);
