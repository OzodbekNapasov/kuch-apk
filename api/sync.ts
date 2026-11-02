// Vercel Function: GET/PUT /api/sync — ilova ma'lumotlarini private Vercel Blob'da saqlash (bulutli sinxronlash).
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";

export interface SyncStorage {
  read(path: string): Promise<{ body: string; etag: string } | null>;
  write(path: string, body: string, ifMatch: string | null): Promise<{ etag: string } | "conflict">;
}

export const SYNC_CODE_RE = /^[A-Z2-7]{32}$/;
export const MAX_DOC_BYTES = 2_000_000;

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const normalizeEtag = (etag: string) => etag.replace(/^W\//, "");

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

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
    return json(200, { doc: JSON.parse(found.body), etag: normalizeEtag(found.etag) });
  }

  if (request.method === "PUT") {
    const text = await request.text();
    if (text.length > MAX_DOC_BYTES) return json(413, { error: "too_large" });
    let payload: { doc?: unknown; etag?: unknown };
    try {
      payload = JSON.parse(text);
    } catch {
      return json(400, { error: "bad_json" });
    }
    const doc = payload?.doc as { app?: unknown } | undefined;
    if (!doc || typeof doc !== "object" || doc.app !== "kuch") return json(400, { error: "bad_doc" });
    const etag = typeof payload.etag === "string" ? normalizeEtag(payload.etag) : null;
    const res = await storage.write(path, JSON.stringify(doc), etag);
    if (res === "conflict") return json(412, { error: "conflict" });
    return json(200, { etag: normalizeEtag(res.etag) });
  }

  return json(405, { error: "method_not_allowed" });
}

const BLOB_TOKEN =
  process.env.BLOB_READ_WRITE_TOKEN ||
  process.env.BLOB_TOKEN ||
  "vercel_blob_rw_Vi7D9F5XAh4DnWvN_Cg9R7ZewhUPhW8lUlTjI2d5B51iq7h";

const storage: SyncStorage = {
  async read(path) {
    try {
      const res = await get(path, {
        token: BLOB_TOKEN,
        access: "private",
        useCache: false,
        headers: { "accept-encoding": "identity" },
      });
      if (!res || res.statusCode !== 200) return null;
      return { body: await new Response(res.stream).text(), etag: res.blob.etag };
    } catch (e) {
      if (e instanceof BlobError && /not found/i.test(e.message)) return null;
      throw e;
    }
  },
  async write(path, body, ifMatch) {
    try {
      const res = await put(path, body, {
        token: BLOB_TOKEN,
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(ifMatch ? { ifMatch } : { allowOverwrite: false }),
      });
      return { etag: res.etag };
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return "conflict";
      if (!ifMatch && e instanceof BlobError && /exist/i.test(e.message)) return "conflict";
      throw e;
    }
  },
};

export default async function handler(request: Request): Promise<Response> {
  return handleSync(request, storage);
}
