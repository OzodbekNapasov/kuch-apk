// public/icons/icon.svg (gantel) dan PWA ikonkalarini yaratadi: 192, 512, maskable 512, apple-touch 180.
// Ishga tushirish: npm run icons
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const dir = path.join(process.cwd(), "public", "icons");
const svg = await fs.readFile(path.join(dir, "icon.svg"));

// Maskable: ikonka xavfsiz zonaga (80%) sig'ishi uchun kichraytirilib, fon bilan to'ldiriladi.
const maskableSvg = Buffer.from(
  svg
    .toString()
    .replace('<rect width="512" height="512" rx="112" fill="#0b0d10"/>', '<rect width="512" height="512" fill="#0b0d10"/>')
    .replace('<g transform="rotate(-35 256 256)"', '<g transform="translate(256 256) scale(0.72) translate(-256 -256) rotate(-35 256 256)"'),
);

const jobs = [
  ["icon-192.png", svg, 192],
  ["icon-512.png", svg, 512],
  ["icon-maskable-512.png", maskableSvg, 512],
  ["apple-touch-icon.png", maskableSvg, 180],
];

for (const [name, src, size] of jobs) {
  await sharp(src, { density: 384 }).resize(size, size).png().toFile(path.join(dir, name));
  console.log(`✓ ${name}`);
}
