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
  if (norm.includes("/exercises/") || norm.includes("/icons/")) {
    // Rasmlar va ikonkalarni uzoqroq keshlaymiz
    return "public, max-age=604800, stale-while-revalidate=86400";
  }
  if (norm.endsWith(".html") || norm.endsWith(".json")) {
    // HTML va JSON tezkor yangilanadigan lekin keshlanadigan
    return "public, max-age=3600, stale-while-revalidate=86400";
  }
  return "public, max-age=86400";
}

async function resolve(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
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
  let cached = fileCache.get(filePath);
  if (cached) return cached;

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

  cached = { raw, gzip, contentType, cacheControl, etag };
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

      // Gzip siqishni tekshirish
      const acceptEncoding = req.headers["accept-encoding"] ?? "";
      const canGzip = Boolean(data.gzip && acceptEncoding.includes("gzip"));

      const headers = {
        "Content-Type": data.contentType,
        "Cache-Control": data.cacheControl,
        ETag: data.etag,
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
