import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // To'liq statik eksport: server yo'q, hamma narsa localStorage'da.
  // Offline (PWA) uchun `out/` papkasi service worker tomonidan to'liq precache qilinadi.
  output: "export",
  images: { unoptimized: true },
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
