// `next build` (output: "export") dan keyin ishlaydi: out/ papkasidagi barcha fayllarni
// precache ro'yxatiga yozib, out/sw.js ni yaratadi. Natijada ilova internetsiz to'liq ishlaydi
// (YouTube videolardan tashqari).
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");

async function walk(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const files = (await walk(OUT))
  .map((f) => "/" + path.relative(OUT, f).split(path.sep).join("/"))
  .filter(
    (u) =>
      u !== "/sw.js" &&
      u !== "/404.html" &&
      !u.startsWith("/videos/") && // videolar ochilganda on-demand keshlanadi (birinchi o'rnatish yengil qoladi)
      !u.endsWith(".map") &&
      !u.endsWith("/.DS_Store"),
  );

// HTML sahifalar toza URL bilan ham keshlanadi: /workout.html → /workout, /index.html → /
const pages = [];
for (const u of files) {
  if (!u.endsWith(".html") || u === "/404.html") continue;
  if (u === "/index.html") pages.push("/");
  else if (u.endsWith("/index.html")) pages.push(u.slice(0, -"/index.html".length));
  else pages.push(u.slice(0, -".html".length));
}

const hash = crypto.createHash("sha256");
for (const u of files.sort()) {
  hash.update(u);
  hash.update(await fs.readFile(path.join(OUT, u)));
}
const version = hash.digest("hex").slice(0, 12);

const precache = [...new Set([...pages, ...files])];

const sw = `/* Avtomatik yaratilgan: scripts/generate-sw.mjs — qo'lda tahrirlamang */
const VERSION = ${JSON.stringify(version)};
const CACHE = "kuch-" + VERSION;
const VIDEO_CACHE = "kuch-videos-v1";
const PAGES = ${JSON.stringify(pages)};
const PRECACHE = ${JSON.stringify(precache)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Bittasi muvaffaqiyatsiz bo'lsa ham qolganlari keshlansin.
      await Promise.all(
        PRECACHE.map((url) =>
          fetch(url, { cache: "reload" })
            .then((res) => (res.ok ? cache.put(url, res) : undefined))
            .catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("kuch-") && k !== CACHE && k !== VIDEO_CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

function pageKey(pathname) {
  const p = pathname.replace(/\\/+$/, "") || "/";
  if (PAGES.includes(p)) return p;
  if (p.endsWith(".html")) return p.slice(0, -5) || "/";
  return null;
}

async function serveVideo(req, url) {
  const cache = await caches.open(VIDEO_CACHE);
  let buf;
  const hit = await cache.match(url.pathname);
  if (hit) {
    buf = await hit.arrayBuffer();
  } else {
    try {
      const net = await fetch(url.pathname);
      if (!net.ok) return net;
      buf = await net.arrayBuffer();
      await cache.put(
        url.pathname,
        new Response(buf.slice(0), {
          status: 200,
          headers: { "Content-Type": "video/mp4", "Content-Length": String(buf.byteLength) },
        }),
      );
    } catch {
      return Response.error();
    }
  }
  const total = buf.byteLength;
  const range = req.headers.get("range");
  if (!range) {
    return new Response(buf, {
      status: 200,
      headers: { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": String(total) },
    });
  }
  const m = /^bytes=(\\d*)-(\\d*)$/.exec(range);
  if (!m) {
    return new Response(buf, {
      status: 200,
      headers: { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": String(total) },
    });
  }
  const start = m[1] ? Number(m[1]) : 0;
  const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
  if (start < 0 || start > end || start >= total) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + total } });
  }
  const slice = buf.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    headers: {
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Range": "bytes " + start + "-" + end + "/" + total,
      "Content-Length": String(slice.byteLength),
    },
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // YouTube va boshqa tashqi so'rovlar — keshsiz
  if (url.pathname.startsWith("/api/")) return; // bulutli sinxronlash — har doim tarmoqdan, keshlanmaydi
  if (url.pathname.startsWith("/videos/")) {
    // Lokal mashq videolari: ochilganda on-demand keshlanadi va offline Range (206) bilan ishlaydi
    event.respondWith(serveVideo(req, url));
    return;
  }

  // Sahifa navigatsiyasi: kesh birinchi (lahzalik 0ms yuklanish), fonda esa yangilanish (stale-while-revalidate).
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const key = pageKey(url.pathname);
        const cached = key ? await cache.match(key) : null;
        if (cached) {
          // Fondan yangilashga harakat qilamiz, foydalanuvchi kutmasdan keshdan darhol ko'radi
          fetch(req)
            .then((res) => {
              if (res.ok && key) cache.put(key, res.clone());
            })
            .catch(() => {});
          return cached;
        }
        try {
          const res = await fetch(req);
          if (res.ok && key) cache.put(key, res.clone());
          return res;
        } catch {
          return (key && (await cache.match(key))) || (await cache.match("/")) || Response.error();
        }
      })(),
    );
    return;
  }

  // Statik fayllar va RSC yuklamalari: kesh birinchi (?_rsc= kabi parametrlar e'tiborsiz).
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok && res.type === "basic") cache.put(url.pathname, res.clone());
        return res;
      } catch {
        return Response.error();
      }
    })(),
  );
});
`;

await fs.writeFile(path.join(OUT, "sw.js"), sw);
const size = (await Promise.all(files.map((u) => fs.stat(path.join(OUT, u))))).reduce((n, s) => n + s.size, 0);
console.log(`✓ out/sw.js — ${precache.length} ta URL precache (${(size / 1024 / 1024).toFixed(1)} MB), versiya ${version}`);
