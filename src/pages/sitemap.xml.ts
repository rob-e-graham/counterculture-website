import D from "../data/redesign-public.json";
import { episodes } from "../data/episodes";
import { sitemapXml } from "../lib/search-discovery.mjs";
export const prerender = true;
export function GET() {
  return new Response(sitemapXml(D, episodes), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
