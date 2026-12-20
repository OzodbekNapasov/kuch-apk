// public/icons/icon.svg dan Android adaptive icon, splash screen va bildirishnoma ikonkalarini yaratadi.
// Ishga tushirish: npm run android:assets
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const resDir = path.join(root, "android", "app", "src", "main", "res");

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#000000"/>
  <g transform="translate(256 256) scale(0.76) translate(-256 -256) rotate(-35 256 256)" fill="#30d158">
    <rect x="150" y="236" width="212" height="40" rx="14"/>
    <rect x="96" y="166" width="46" height="180" rx="18"/>
    <rect x="54" y="196" width="40" height="120" rx="16"/>
    <rect x="370" y="166" width="46" height="180" rx="18"/>
    <rect x="418" y="196" width="40" height="120" rx="16"/>
  </g>
</svg>`;

// Adaptive foreground: 66% xavfsiz zonaga mos shaffof fonli gantel
const FOREGROUND_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <g transform="translate(256 256) scale(0.56) translate(-256 -256) rotate(-35 256 256)" fill="#30d158">
    <rect x="150" y="236" width="212" height="40" rx="14"/>
    <rect x="96" y="166" width="46" height="180" rx="18"/>
    <rect x="54" y="196" width="40" height="120" rx="16"/>
    <rect x="370" y="166" width="46" height="180" rx="18"/>
    <rect x="418" y="196" width="40" height="120" rx="16"/>
  </g>
</svg>`;

const ROUND_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <circle cx="256" cy="256" r="256" fill="#000000"/>
  <g transform="translate(256 256) scale(0.70) translate(-256 -256) rotate(-35 256 256)" fill="#30d158">
    <rect x="150" y="236" width="212" height="40" rx="14"/>
    <rect x="96" y="166" width="46" height="180" rx="18"/>
    <rect x="54" y="196" width="40" height="120" rx="16"/>
    <rect x="370" y="166" width="46" height="180" rx="18"/>
    <rect x="418" y="196" width="40" height="120" rx="16"/>
  </g>
</svg>`;

const SPLASH_SVG = (w, h) => {
  const s = Math.min(w, h);
  const iconScale = (s * 0.28) / 512;
  const cx = w / 2;
  const cy = h / 2 - s * 0.04;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#000000"/>
  <g transform="translate(${cx} ${cy}) scale(${iconScale}) translate(-256 -256) rotate(-35 256 256)" fill="#30d158">
    <rect x="150" y="236" width="212" height="40" rx="14"/>
    <rect x="96" y="166" width="46" height="180" rx="18"/>
    <rect x="54" y="196" width="40" height="120" rx="16"/>
    <rect x="370" y="166" width="46" height="180" rx="18"/>
    <rect x="418" y="196" width="40" height="120" rx="16"/>
  </g>
</svg>`;
};

// Android status bar / notification kichik oq vektor ikonkasi (24dp)
const STAT_ICON_XML = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24"
    android:tint="#FFFFFF">
    <group
        android:pivotX="12"
        android:pivotY="12"
        android:rotation="-35">
        <path android:fillColor="#FFFFFF" android:pathData="M7,11 L17,11 L17,13 L7,13 Z"/>
        <path android:fillColor="#FFFFFF" android:pathData="M4.5,7.5 L6.8,7.5 L6.8,16.5 L4.5,16.5 Z"/>
        <path android:fillColor="#FFFFFF" android:pathData="M2.2,9.2 L4.0,9.2 L4.0,14.8 L2.2,14.8 Z"/>
        <path android:fillColor="#FFFFFF" android:pathData="M17.2,7.5 L19.5,7.5 L19.5,16.5 L17.2,16.5 Z"/>
        <path android:fillColor="#FFFFFF" android:pathData="M20.0,9.2 L21.8,9.2 L21.8,14.8 L20.0,14.8 Z"/>
    </group>
</vector>
`;

const MIPMAPS = [
  ["mipmap-mdpi", 48, 108],
  ["mipmap-hdpi", 72, 162],
  ["mipmap-xhdpi", 96, 216],
  ["mipmap-xxhdpi", 144, 324],
  ["mipmap-xxxhdpi", 192, 432],
];

for (const [folder, legacySize, fgSize] of MIPMAPS) {
  const dir = path.join(resDir, folder);
  await fs.mkdir(dir, { recursive: true });
  await sharp(Buffer.from(ICON_SVG), { density: 384 }).resize(legacySize, legacySize).png().toFile(path.join(dir, "ic_launcher.png"));
  await sharp(Buffer.from(ROUND_SVG), { density: 384 }).resize(legacySize, legacySize).png().toFile(path.join(dir, "ic_launcher_round.png"));
  await sharp(Buffer.from(FOREGROUND_SVG), { density: 384 }).resize(fgSize, fgSize).png().toFile(path.join(dir, "ic_launcher_foreground.png"));
}

// Adaptive icon fon rangi: qora (#000000)
const bgColorPath = path.join(resDir, "values", "ic_launcher_background.xml");
await fs.mkdir(path.dirname(bgColorPath), { recursive: true });
await fs.writeFile(
  bgColorPath,
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#000000</color>\n</resources>\n`,
  "utf8",
);

// Splash screenlar
const SPLASHES = [
  ["drawable", 480, 800],
  ["drawable-port-mdpi", 320, 480],
  ["drawable-port-hdpi", 480, 800],
  ["drawable-port-xhdpi", 720, 1280],
  ["drawable-port-xxhdpi", 960, 1600],
  ["drawable-port-xxxhdpi", 1280, 1920],
  ["drawable-land-mdpi", 480, 320],
  ["drawable-land-hdpi", 800, 480],
  ["drawable-land-xhdpi", 1280, 720],
  ["drawable-land-xxhdpi", 1600, 960],
  ["drawable-land-xxxhdpi", 1920, 1280],
];

for (const [folder, w, h] of SPLASHES) {
  const dir = path.join(resDir, folder);
  await fs.mkdir(dir, { recursive: true });
  await sharp(Buffer.from(SPLASH_SVG(w, h))).png().toFile(path.join(dir, "splash.png"));
}

// Notification kichik ikonkasi
const statPath = path.join(resDir, "drawable", "ic_stat_kuch.xml");
await fs.writeFile(statPath, STAT_ICON_XML, "utf8");

console.log("✓ Android adaptive icons, OLED splash screens, and notification icon generated.");
