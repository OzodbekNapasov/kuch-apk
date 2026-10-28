"use client";

export const FLASH_EVENT = "kuch:flash";

export function canVibrate(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

/** Ekranni qisqa yonib-o'chirish (iOS'da tebranish o'rniga). `FlashOverlay` tinglaydi. */
export function flash() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(FLASH_EVENT));
}

/** Tebranish; qo'llab-quvvatlanmasa — vizual flash. */
export function buzz(pattern: number | number[]) {
  if (canVibrate()) {
    try {
      if (navigator.vibrate(pattern)) return;
    } catch {
      /* pastga */
    }
  }
  flash();
}
