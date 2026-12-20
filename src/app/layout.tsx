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
  themeColor: "#000000",
};

/** Yon menyu va qorong'i mavzu holatini birinchi chizishdan oldin qo'llash (chaqnash va siljishsiz). */
const themeScript = `(function(){try{var s=(JSON.parse(localStorage.getItem('kuch-settings')||'{}').state||{}).settings||{};var d=document.documentElement.dataset;d.theme='dark';d.sidebar=s.sidebarCollapsed?'collapsed':'expanded'}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="relative min-h-dvh bg-bg text-text antialiased overflow-x-hidden selection:bg-[#30d158]/30 selection:text-white">
        <Providers>
          {children}
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
