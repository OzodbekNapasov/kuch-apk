// Vercel Function: GET/PUT /api/sync — ilova ma'lumotlarini private Vercel Blob'da saqlash (bulutli sinxronlash).
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";

export interface SyncStorage {
  read(path: string): Promise<{ body: string; etag: string } | null>;
  write(path: string, body: string, ifMatch: string | null): Promise<{ etag: string } | "conflict">;
}

export const SYNC_CODE_RE = /^[A-Z2-7]{32}$/;
export const MAX_DOC_BYTES = 2_000_000;

interface SyncRequest {
  method?: string;
  headers?: Headers | Record<string, string | string[] | undefined>;
  body?: unknown;
  text?: () => Promise<string>;
  on?: (event: string, listener: (chunk?: Buffer | string) => void) => void;
}

interface SyncNodeResponse {
  status(code: number): SyncNodeResponse;
  setHeader(name: string, value: string): void;
  send(body: string): void;
  json(data: unknown): void;
}

function getHeader(req: SyncRequest, name: string): string {
  const headers = req.headers;
  if (!headers) return "";
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name) || "";
  }
  const map = headers as Record<string, string | string[] | undefined>;
  const val = map[name.toLowerCase()] ?? map[name] ?? "";
  return Array.isArray(val) ? (val[0] ?? "") : val;
}

async function readBodyText(req: SyncRequest): Promise<string> {
  if (typeof req.text === "function") {
    return await req.text();
  }
  if (typeof req.body === "string") {
    return req.body;
  }
  if (req.body && typeof req.body === "object") {
    return JSON.stringify(req.body);
  }
  if (typeof req.on !== "function") return "";
  return new Promise((resolve) => {
    let data = "";
    let size = 0;
    req.on?.("data", (chunk) => {
      if (chunk == null) return;
      const part = typeof chunk === "string" ? chunk : chunk.toString("utf8");
      size += Buffer.byteLength(part, "utf8");
      if (size <= MAX_DOC_BYTES + 1) data += part;
    });
    req.on?.("end", () => resolve(data));
    req.on?.("error", () => resolve(""));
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

export async function handleSync(request: SyncRequest, storage: SyncStorage): Promise<Response> {
  const auth = getHeader(request, "authorization");
  const code = auth.replace(/^Bearer\s+/i, "").trim();
  if (!SYNC_CODE_RE.test(code)) return jsonResponse(401, { error: "bad_code" });
  const path = await syncPath(code);

  const method = (request.method || "GET").toUpperCase();

  if (method === "GET") {
    const found = await storage.read(path);
    if (!found) return jsonResponse(404, { error: "not_found" });
    try {
      return jsonResponse(200, { doc: JSON.parse(found.body) as unknown, etag: normalizeEtag(found.etag) });
    } catch {
      return jsonResponse(500, { error: "corrupt_doc" });
    }
  }

  if (method === "PUT") {
    let payload: Record<string, unknown> | null = null;
    if (request.body && typeof request.body === "object" && !Buffer.isBuffer(request.body)) {
      payload = request.body as Record<string, unknown>;
    } else {
      const text = await readBodyText(request);
      if (Buffer.byteLength(text, "utf8") > MAX_DOC_BYTES) return jsonResponse(413, { error: "too_large" });
      try {
        const parsed: unknown = JSON.parse(text);
        if (parsed && typeof parsed === "object") payload = parsed as Record<string, unknown>;
      } catch {
        return jsonResponse(400, { error: "bad_json" });
      }
    }

    const doc = payload?.doc as { app?: unknown } | undefined;
    if (!doc || typeof doc !== "object" || doc.app !== "kuch") return jsonResponse(400, { error: "bad_doc" });
    const serialized = JSON.stringify(doc);
    if (Buffer.byteLength(serialized, "utf8") > MAX_DOC_BYTES) return jsonResponse(413, { error: "too_large" });
    const etag = typeof payload?.etag === "string" ? normalizeEtag(payload.etag) : null;
    const res = await storage.write(path, serialized, etag);
    if (res === "conflict") return jsonResponse(412, { error: "conflict" });
    return jsonResponse(200, { etag: normalizeEtag(res.etag) });
  }

  return jsonResponse(405, { error: "method_not_allowed" });
}

function getBlobToken(): string | null {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_TOKEN || null;
}

function createBlobStorage(token: string): SyncStorage {
  return {
    async read(path) {
      try {
        const res = await get(path, {
          token,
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
          token,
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
}

export default async function handler(req: SyncRequest, res: SyncNodeResponse) {
  const token = getBlobToken();
  if (!token) {
    res.status(503).json({ error: "not_configured" });
    return;
  }
  try {
    const response = await handleSync(req, createBlobStorage(token));
    res.status(response.status);
    response.headers.forEach((val, key) => res.setHeader(key, val));
    res.send(await response.text());
  } catch (err) {
    console.error("[api/sync]", err);
    res.status(500).json({ error: "server_error" });
  }
}
