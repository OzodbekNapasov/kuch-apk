import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Kuch — uy mashg'ulotlari", template: "%s · Kuch" },
  description: "Gantel va rezina bilan shaxsiy uy mashg'ulotlari: triset, taymer, progress.",
  applicationName: "Kuch",
  appleWebApp: { capable: true, title: "Kuch", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0d10" },
    { media: "(prefers-color-scheme: light)", color: "#f4f6f8" },
  ],
};

/** Mavzu va yon menyu holatini birinchi chizishdan oldin qo'llash (chaqnash va siljishsiz). */
const themeScript = `(function(){try{var s=(JSON.parse(localStorage.getItem('kuch-settings')||'{}').state||{}).settings||{};var t=s.theme||'system';if(t==='system'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}var d=document.documentElement.dataset;d.theme=t;d.sidebar=s.sidebarCollapsed?'collapsed':'expanded'}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="relative min-h-dvh antialiased overflow-x-hidden selection:bg-emerald-500/30 selection:text-emerald-300">
        {/* Glassmorphism ambient nurli orqa fon (Mesh glow) */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-32 -top-32 h-[450px] w-[450px] rounded-full bg-emerald-500/12 blur-[120px]" />
          <div className="absolute -right-32 top-1/4 h-[450px] w-[450px] rounded-full bg-blue-500/10 blur-[130px]" />
          <div className="absolute left-1/3 -bottom-32 h-[500px] w-[500px] rounded-full bg-emerald-600/10 blur-[140px]" />
        </div>
        <Providers>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
