"use client";

import { useEffect } from "react";
import { nativeKeepAwake } from "./native";

/**
 * Mashg'ulot davomida ekran o'chmasligi uchun Wake Lock:
 * Android APK'da native FLAG_KEEP_SCREEN_ON, brauzerda Screen Wake Lock API.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) {
      nativeKeepAwake(false);
      return;
    }
    nativeKeepAwake(true);

    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      return () => nativeKeepAwake(false);
    }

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
      nativeKeepAwake(false);
      document.removeEventListener("visibilitychange", onVisible);
      if (sentinel && !sentinel.released) void sentinel.release().catch(() => {});
    };
  }, [active]);
}
