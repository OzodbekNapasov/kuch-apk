// `next build` (output: "export") dan keyin, generate-sw.mjs dan OLDIN ishlaydi.
//
// Next 16 (16.4.3) Windows'dagi xatosi: segment-prefetch fayl nomi
// `__next${segmentPath.replace(/\//g, ".")}.txt` bilan yasaladi, lekin Windows'da segmentPath'da `\` bo'ladi
// (`/progress\__PAGE__`) — u almashtirilmaydi va path.join uni papka deb yozadi:
//   out/progress/__next.progress/__PAGE__.txt      ← yozilgan
//   out/progress/__next.progress.__PAGE__.txt      ← brauzer so'raydi (404)
// Linux'da (Vercel) fayllar to'g'ri chiqadi — u yerda bu skript hech narsa qilmaydi.
//
// Skript `__next.*` papkalaridagi fayllarni nuqtali nomga ko'chiradi va bo'sh papkani o'chiradi.
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");

async function filesIn(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await filesIn(full)));
    else out.push(full);
  }
  return out;
}

/** out/ ichidagi barcha `__next.*` papkalari (ichma-ich qidirmasdan — ular faqat sahifa papkalarida bo'ladi). */
async function segmentDirs(dir) {
  const found = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name.startsWith("__next.")) found.push(full);
    else if (entry.name !== "_next") found.push(...(await segmentDirs(full)));
  }
  return found;
}

let moved = 0;
for (const dir of await segmentDirs(OUT)) {
  for (const file of await filesIn(dir)) {
    const rel = path.relative(dir, file).split(path.sep).join(".");
    const dest = path.join(path.dirname(dir), `${path.basename(dir)}.${rel}`);
    await fs.rename(file, dest);
    moved++;
  }
  await fs.rm(dir, { recursive: true, force: true });
}
console.log(moved ? `✓ ${moved} ta segment-prefetch fayli to'g'ri nomga ko'chirildi` : "✓ segment-prefetch fayllari joyida");
