import D from "../data/redesign-public.json";
import { publicCatalogue } from "../lib/search-discovery.mjs";
export const prerender = true;
export function GET() { return new Response(JSON.stringify(publicCatalogue(D), null, 2)+"\n", { headers:{"Content-Type":"application/json; charset=utf-8"} }); }
