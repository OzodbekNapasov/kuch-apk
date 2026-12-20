// out/ papkasini lokal tekshirish uchun yuqori tezlikdagi keshli statik server.
// Barcha fayllarni RAM'da keshlaydi, Gzip siqishni va to'liq brauzer kesh sarlavhalarini qo'llaydi.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = path.join(process.cwd(), "out");
const PORT = Number(process.env.PORT ?? 3000);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Tezkor operativ xotiradagi (RAM) kesh
const fileCache = new Map();

function getCacheControl(filePath) {
  const norm = filePath.replace(/\\/g, "/");
  if (norm.endsWith("/sw.js")) {
    return "no-cache, no-store, must-revalidate";
  }
  if (norm.includes("/_next/static/")) {
    // Next.js hashed assetlar hech qachon o'zgarmaydi
    return "public, max-age=31536000, immutable";
  }
  if (norm.includes("/exercises/") || norm.includes("/icons/") || norm.includes("/videos/")) {
    // Rasmlar, ikonkalar va lokal videolarni uzoqroq keshlaymiz
    return "public, max-age=604800, stale-while-revalidate=86400";
  }
  if (norm.endsWith(".html")) {
    // HTML har safar ETag bo'yicha tekshiriladi — build yangilansa darhol yangi versiya ochiladi
    return "no-cache";
  }
  if (norm.endsWith(".json")) {
    return "public, max-age=300, stale-while-revalidate=3600";
  }
  return "public, max-age=86400";
}

async function resolve(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const clean = path.normalize(decoded).replace(/^([/\\])+/, "");
  const base = path.join(ROOT, clean);
  const rel = path.relative(ROOT, base);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  for (const c of [base, `${base}.html`, path.join(base, "index.html")]) {
    try {
      if ((await fs.stat(c)).isFile()) return c;
    } catch {
      /* keyingisi */
    }
  }
  return null;
}

async function getFileData(filePath) {
  const { mtimeMs } = await fs.stat(filePath);
  let cached = fileCache.get(filePath);
  if (cached && cached.mtimeMs === mtimeMs) return cached;

  const raw = await fs.readFile(filePath);
  const ext = path.extname(filePath);
  const contentType = TYPES[ext] ?? "application/octet-stream";
  const cacheControl = getCacheControl(filePath);
  const etag = `"${crypto.createHash("md5").update(raw).digest("hex").slice(0, 16)}"`;

  // Matnli va SVG fayllarni oldindan Gzip bilan siqamiz
  let gzip = null;
  if (/^(text\/|application\/(javascript|json|manifest\+json)|image\/svg\+xml)/.test(contentType)) {
    try {
      gzip = zlib.gzipSync(raw, { level: 6 });
    } catch {
      gzip = null;
    }
  }

  cached = { mtimeMs, raw, gzip, contentType, cacheControl, etag };
  fileCache.set(filePath, cached);
  return cached;
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const file = (await resolve(url.pathname)) ?? path.join(ROOT, "404.html");
    const status = file.endsWith("404.html") && url.pathname !== "/404" ? 404 : 200;

    try {
      const data = await getFileData(file);

      // ETag tekshiruvi (304 Not Modified — tarmoq orqali ortiqcha bayt uzatmaslik uchun)
      if (req.headers["if-none-match"] === data.etag) {
        res.writeHead(304, {
          "Cache-Control": data.cacheControl,
          ETag: data.etag,
        });
        res.end();
        return;
      }

      // Video uchun HTTP Range (206 Partial Content) — Chrome/Safari sikl va qidirishda shart
      const rangeHeader = req.headers.range;
      if (rangeHeader && status === 200 && data.contentType.startsWith("video/")) {
        const total = data.raw.length;
        const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
        if (m) {
          const start = m[1] ? Number(m[1]) : 0;
          const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
          if (start >= 0 && start <= end && start < total) {
            const chunk = data.raw.subarray(start, end + 1);
            res.writeHead(206, {
              "Content-Type": data.contentType,
              "Cache-Control": data.cacheControl,
              ETag: data.etag,
              "Accept-Ranges": "bytes",
              "Content-Range": `bytes ${start}-${end}/${total}`,
              "Content-Length": chunk.length,
            });
            res.end(chunk);
            return;
          }
          res.writeHead(416, { "Content-Range": `bytes */${total}` });
          res.end();
          return;
        }
      }

      // Gzip siqishni tekshirish
      const acceptEncoding = req.headers["accept-encoding"] ?? "";
      const canGzip = Boolean(data.gzip && acceptEncoding.includes("gzip"));

      const headers = {
        "Content-Type": data.contentType,
        "Cache-Control": data.cacheControl,
        ETag: data.etag,
        ...(data.contentType.startsWith("video/") ? { "Accept-Ranges": "bytes" } : {}),
        ...(data.gzip ? { Vary: "Accept-Encoding" } : {}),
      };

      if (canGzip) {
        headers["Content-Encoding"] = "gzip";
        headers["Content-Length"] = data.gzip.length;
        res.writeHead(status, headers);
        res.end(data.gzip);
      } else {
        headers["Content-Length"] = data.raw.length;
        res.writeHead(status, headers);
        res.end(data.raw);
      }
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Topilmadi");
    }
  })
  .listen(PORT, () => console.log(`Kuch (tezkor keshli server): http://localhost:${PORT}`));
