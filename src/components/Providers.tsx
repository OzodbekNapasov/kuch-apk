"use client";

import { useEffect, useState, type ReactNode } from "react";
import { startCloudSync } from "@/lib/cloudSync";
import { useHydrated, useRehydrateStores } from "@/store/hydration";
import { useSettings } from "@/store/settings";
import { FLASH_EVENT } from "@/lib/haptics";

function useThemeSync() {
  const theme = useSettings((s) => s.settings.theme);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const resolved = theme === "system" ? (mq.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
}

/** Bulutli sinxronlash: store'lar tiklangandan keyin kuzatuv va triggerlar (kod bo'lmasa — faqat o'zgarish vaqti yoziladi). */
function useCloudSync() {
  const hydrated = useHydrated();
  useEffect(() => {
    if (!hydrated) return;
    return startCloudSync();
  }, [hydrated]);
}

function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
}

function FlashOverlay() {
  const [key, setKey] = useState(0);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    const on = () => {
      setKey((k) => k + 1);
      setVisible(true);
      // Fon/yashirin oynada CSS animatsiyasi to'xtab qolishi mumkin — qatlam baribir olib tashlanadi.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVisible(false), 500);
    };
    window.addEventListener(FLASH_EVENT, on);
    return () => {
      window.removeEventListener(FLASH_EVENT, on);
      window.clearTimeout(timer);
    };
  }, []);
  if (!visible) return null;
  return <div key={key} aria-hidden className="flash-overlay pointer-events-none fixed inset-0 z-[100] bg-accent" />;
}

export function Providers({ children }: { children: ReactNode }) {
  useRehydrateStores();
  useThemeSync();
  useServiceWorker();
  useCloudSync();
  return (
    <>
      {children}
      <FlashOverlay />
    </>
  );
}
