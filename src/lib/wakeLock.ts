"use client";

import { useEffect } from "react";

/**
 * Mashg'ulot davomida ekran o'chmasligi uchun Screen Wake Lock.
 * Sahifa yashirilganda brauzer qulfni bo'shatadi — qayta ko'ringanda yana so'raladi.
 * Qo'llab-quvvatlanmasa jim o'tib ketadi.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== "visible" || cancelled) return;
      try {
        sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) void sentinel.release().catch(() => {});
      } catch {
        /* masalan, quvvat tejash rejimi — jim */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (sentinel && !sentinel.released) void sentinel.release().catch(() => {});
    };
  }, [active]);
}
