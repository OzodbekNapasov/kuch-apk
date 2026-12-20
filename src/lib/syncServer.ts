/**
 * Bulutli sinxronlash serveri (Vercel Function `api/sync.ts` chaqiradi). Saqlagich tashqaridan beriladi —
 * ishlab chiqarishda Vercel Blob (private), testlarda xotiradagi Map.
 *
 * Himoya: login yo'q, shuning uchun har qurilma juftligi uchun tasodifiy 160-bitli sinxronlash kodi.
 * Server kodni saqlamaydi — faqat uning SHA-256 xeshidan fayl yo'li yasaladi.
 * Ziddiyat: yozish ETag bo'yicha shartli (boshqa qurilma oraliqda yozgan bo'lsa — 412, mijoz qayta birlashtiradi).
 */

export interface SyncStorage {
  read(path: string): Promise<{ body: string; etag: string } | null>;
  /** ifMatch null — faqat yangi fayl (mavjud bo'lsa "conflict") */
  write(path: string, body: string, ifMatch: string | null): Promise<{ etag: string } | "conflict">;
}

/** 32 ta base32 belgi (A–Z, 2–7) = 160 bit */
export const SYNC_CODE_RE = /^[A-Z2-7]{32}$/;
export const MAX_DOC_BYTES = 2_000_000;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

/**
 * Blob o'qishda ETag "kuchsiz" (W/"…") qaytishi mumkin, shartli yozish esa kuchli ETag kutadi —
 * W/ prefiksi olib tashlanadi (aks holda har bir yozish 412 bo'lardi).
 */
export const normalizeEtag = (etag: string) => etag.replace(/^W\//, "");

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Kod → saqlagichdagi fayl yo'li (kodning o'zi hech qayerga yozilmaydi). */
export async function syncPath(code: string): Promise<string> {
  return `sync/${await sha256Hex(`kuch-sync:${code}`)}.json`;
}

export async function handleSync(request: Request, storage: SyncStorage): Promise<Response> {
  const code = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  if (!SYNC_CODE_RE.test(code)) return json(401, { error: "bad_code" });
  const path = await syncPath(code);

  if (request.method === "GET") {
    const found = await storage.read(path);
    if (!found) return json(404, { error: "not_found" });
    try {
      return json(200, { doc: JSON.parse(found.body) as unknown, etag: normalizeEtag(found.etag) });
    } catch {
      return json(500, { error: "corrupt_doc" });
    }
  }

  if (request.method === "PUT") {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_DOC_BYTES) return json(413, { error: "too_large" });
    let payload: { doc?: unknown; etag?: unknown };
    try {
      payload = JSON.parse(text);
    } catch {
      return json(400, { error: "bad_json" });
    }
    const doc = payload?.doc as { app?: unknown } | undefined;
    if (!doc || typeof doc !== "object" || doc.app !== "kuch") return json(400, { error: "bad_doc" });
    const serialized = JSON.stringify(doc);
    if (new TextEncoder().encode(serialized).length > MAX_DOC_BYTES) return json(413, { error: "too_large" });
    const etag = typeof payload.etag === "string" ? normalizeEtag(payload.etag) : null;
    const res = await storage.write(path, serialized, etag);
    if (res === "conflict") return json(412, { error: "conflict" });
    return json(200, { etag: normalizeEtag(res.etag) });
  }

  return json(405, { error: "method_not_allowed" });
}
