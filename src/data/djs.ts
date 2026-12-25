import { djRecords } from "./djs-data";
import type { DjRecord } from "./djs-data";
import canonical from "./redesign-public.json";

export type Dj = DjRecord;

// The legacy roster defines membership, order and roles. Published artist
// identity and biography come from the single existing public registry by slug.
export const djs: Dj[] = djRecords.map((record) => {
  const artist = canonical.artists.find((a) => a.slug === record.slug);
  return artist ? { ...record, name: artist.name, bio: artist.bio || record.bio } : record;
});
export const legacyDjNames = djRecords.map((record) => record.name);
