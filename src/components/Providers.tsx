"use client";

import { useEffect, useState, type ReactNode } from "react";
import { startCloudSync } from "@/lib/cloudSync";
import { useHydrated, useRehydrateStores } from "@/store/hydration";
import { FLASH_EVENT } from "@/lib/haptics";
import { initNativeShell, isNativeApp } from "@/lib/native";

function useThemeSync() {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
  }, []);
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
    // Capacitor APK ichida barcha fayllar lokal paketlangan — Service Worker kerak emas.
    if (isNativeApp()) return;
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
}

function useNativeShell() {
  const hydrated = useHydrated();
  useEffect(() => {
    if (hydrated) void initNativeShell();
  }, [hydrated]);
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
  useNativeShell();
  useServiceWorker();
  useCloudSync();
  return (
    <>
      {children}
      <FlashOverlay />
    </>
  );
}
