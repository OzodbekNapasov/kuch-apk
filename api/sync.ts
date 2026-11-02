// Vercel Function: GET/PUT /api/sync — ilova ma'lumotlarini private Vercel Blob'da saqlash (bulutli sinxronlash).
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";

export interface SyncStorage {
  read(path: string): Promise<{ body: string; etag: string } | null>;
  write(path: string, body: string, ifMatch: string | null): Promise<{ etag: string } | "conflict">;
}

export const SYNC_CODE_RE = /^[A-Z2-7]{32}$/;
export const MAX_DOC_BYTES = 2_000_000;

function getHeader(req: any, name: string): string {
  if (typeof req?.headers?.get === "function") {
    return req.headers.get(name) || "";
  }
  const val = req?.headers?.[name.toLowerCase()] ?? req?.headers?.[name] ?? "";
  return Array.isArray(val) ? val[0] : String(val);
}

async function readBodyText(req: any): Promise<string> {
  if (typeof req?.text === "function") {
    return await req.text();
  }
  if (typeof req?.body === "string") {
    return req.body;
  }
  if (req?.body && typeof req.body === "object") {
    return JSON.stringify(req.body);
  }
  return new Promise((resolve) => {
    let data = "";
    req?.on?.("data", (chunk: any) => (data += chunk));
    req?.on?.("end", () => resolve(data));
    req?.on?.("error", () => resolve(""));
  });
}

const jsonResponse = (status: number, data: unknown) =>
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

export async function handleSync(request: any, storage: SyncStorage): Promise<Response> {
  const auth = getHeader(request, "authorization");
  const code = auth.replace(/^Bearer\s+/i, "").trim();
  if (!SYNC_CODE_RE.test(code)) return jsonResponse(401, { error: "bad_code" });
  const path = await syncPath(code);

  const method = (request.method || "GET").toUpperCase();

  if (method === "GET") {
    const found = await storage.read(path);
    if (!found) return jsonResponse(404, { error: "not_found" });
    return jsonResponse(200, { doc: JSON.parse(found.body), etag: normalizeEtag(found.etag) });
  }

  if (method === "PUT") {
    let payload: any = request.body;
    if (typeof payload === "string") {
      try {
        payload = JSON.parse(payload);
      } catch {
        return jsonResponse(400, { error: "bad_json" });
      }
    } else if (!payload || typeof payload !== "object") {
      const text = await readBodyText(request);
      if (text.length > MAX_DOC_BYTES) return jsonResponse(413, { error: "too_large" });
      try {
        payload = JSON.parse(text);
      } catch {
        return jsonResponse(400, { error: "bad_json" });
      }
    }
    const doc = payload?.doc as { app?: unknown } | undefined;
    if (!doc || typeof doc !== "object" || doc.app !== "kuch") return jsonResponse(400, { error: "bad_doc" });
    const etag = typeof payload.etag === "string" ? normalizeEtag(payload.etag) : null;
    const res = await storage.write(path, JSON.stringify(doc), etag);
    if (res === "conflict") return jsonResponse(412, { error: "conflict" });
    return jsonResponse(200, { etag: normalizeEtag(res.etag) });
  }

  return jsonResponse(405, { error: "method_not_allowed" });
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

export default async function handler(req: any, res: any) {
  try {
    const response = await handleSync(req, storage);
    res.status(response.status);
    response.headers.forEach((val: string, key: string) => res.setHeader(key, val));
    const body = await response.text();
    res.send(body);
  } catch (err: any) {
    res.status(500).json({ error: "server_error", message: err?.message || String(err) });
  }
}
