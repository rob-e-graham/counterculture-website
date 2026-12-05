// Turns a public SoundCloud, Mixcloud or YouTube link into its official
// embed player. Anything else returns null and the page shows a plain link.

import type { MixProvider } from "../data/artists";

export type Player = {
  provider: MixProvider;
  label: string;
  src: string;
  height?: number;
  aspect?: string;
  allow: string;
};

const parse = (raw: string) => {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

export function providerOf(raw: string): MixProvider | null {
  const url = parse(raw);
  if (!url) return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "soundcloud.com" || host === "on.soundcloud.com") return "soundcloud";
  if (host === "mixcloud.com") return "mixcloud";
  if (host === "youtube.com" || host === "youtu.be" || host === "music.youtube.com") return "youtube";
  return null;
}

const youtubeId = (url: URL) => {
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (url.searchParams.get("v")) id = url.searchParams.get("v");
  else {
    const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
    id = m ? m[1] : null;
  }
  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
};

export function playerFor(raw: string, accent = "#92ff00"): Player | null {
  const url = parse(raw);
  const provider = providerOf(raw);
  if (!url || !provider) return null;

  if (provider === "soundcloud") {
    const params = new URLSearchParams({
      url: url.href,
      color: accent,
      auto_play: "false",
      hide_related: "true",
      show_comments: "false",
      show_user: "true",
      show_reposts: "false",
      visual: "false"
    });
    const isSet = url.pathname.includes("/sets/");
    return {
      provider,
      label: "SoundCloud",
      src: `https://w.soundcloud.com/player/?${params}`,
      height: isSet ? 360 : 166,
      allow: "autoplay"
    };
  }

  if (provider === "mixcloud") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    // Same host as MixcloudPlayer.astro: the www widget redirect drops the
    // path inside in-app browsers.
    const feed = encodeURIComponent(`/${parts.join("/")}/`);
    return {
      provider,
      label: "Mixcloud",
      src: `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&light=0&feed=${feed}`,
      height: 120,
      allow: "autoplay"
    };
  }

  const id = youtubeId(url);
  if (!id) return null;
  return {
    provider,
    label: "YouTube",
    src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
    aspect: "16 / 9",
    allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
  };
}
