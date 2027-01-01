import D from "../data/redesign-public.json";
import { publicIndexText } from "../lib/search-discovery.mjs";
export const prerender = true;
export function GET() { return new Response(publicIndexText(D), { headers:{"Content-Type":"text/plain; charset=utf-8"} }); }
