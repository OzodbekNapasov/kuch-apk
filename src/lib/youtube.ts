export interface YouTubeRef {
  id: string;
  start?: number; // soniya
}

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** "90", "90s", "1m30s", "1h2m3s", "01:30" → soniya */
export function parseTimestamp(t: string | null | undefined): number | undefined {
  if (!t) return undefined;
  const v = t.trim();
  if (/^\d+$/.test(v)) return Number(v);
  if (/^\d+(:\d{1,2}){1,2}$/.test(v)) {
    return v.split(":").reduce((acc, x) => acc * 60 + Number(x), 0);
  }
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (!m || (!m[1] && !m[2] && !m[3])) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/**
 * YouTube havolasini tahlil qiladi:
 * youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, m.youtube.com, youtube.com/embed/, &t= / ?t= / start=.
 */
export function parseYouTubeUrl(raw: string): YouTubeRef | null {
  let input = raw.trim();
  if (!input) return null;
  if (!/^https?:\/\//i.test(input)) input = `https://${input}`;
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;

  if (host === "youtu.be") {
    id = url.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0])) id = parts[1] ?? null;
  }
  if (!id || !ID_RE.test(id)) return null;

  const hashT = url.hash.match(/t=([^&]+)/)?.[1];
  const start = parseTimestamp(url.searchParams.get("t") ?? url.searchParams.get("start") ?? hashT);
  return start ? { id, start } : { id };
}

export function embedUrl(ref: YouTubeRef): string {
  const q = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1", autoplay: "1" });
  if (ref.start) q.set("start", String(ref.start));
  return `https://www.youtube-nocookie.com/embed/${ref.id}?${q.toString()}`;
}

/** Mashq ko'rinishi uchun: ovozsiz, boshqaruvlarsiz, cheksiz takrorlanadigan embed. */
export function loopEmbedUrl(ref: YouTubeRef): string {
  const q = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: ref.id, // loop faqat playlist bilan ishlaydi
    controls: "0",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    disablekb: "1",
    iv_load_policy: "3",
    fs: "0",
    enablejsapi: "1", // teginishda postMessage orqali playVideo
  });
  if (ref.start) q.set("start", String(ref.start));
  return `https://www.youtube-nocookie.com/embed/${ref.id}?${q.toString()}`;
}

/** Embed pleeri joylashgan origin (postMessage uchun). */
export const YT_EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/** YouTube iframe protokoli: pleer holati (-1 boshlanmagan, 0 tugadi, 1 ijro, 2 pauza, 3 buferlash, 5 tayyor). */
export interface YTMessage {
  event: string;
  state?: number;
  time?: number;
}

/** Pleerdan kelgan xabarni tahlil qiladi; YouTube xabari bo'lmasa — null. */
export function parseYTMessage(data: unknown): YTMessage | null {
  if (typeof data !== "string") return null;
  let d: unknown;
  try {
    d = JSON.parse(data);
  } catch {
    return null;
  }
  if (!d || typeof d !== "object" || typeof (d as { event?: unknown }).event !== "string") return null;
  const { event, info } = d as { event: string; info?: { playerState?: unknown; currentTime?: unknown } | null };
  const out: YTMessage = { event };
  if (info && typeof info.playerState === "number") out.state = info.playerState;
  if (info && typeof info.currentTime === "number") out.time = info.currentTime;
  return out;
}

/** Pleerga yuboriladigan xabarlar: tanishuv ("listening") va buyruq. */
export const ytListening = () => JSON.stringify({ event: "listening", id: 1, channel: "widget" });
export const ytCommand = (func: string, args: unknown[] = []) => JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" });

export function thumbnailUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function searchUrl(nameEn: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${nameEn} proper form`)}`;
}
