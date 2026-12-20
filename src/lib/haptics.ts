"use client";

import { isNativeApp, nativeHaptic, type NativeHapticKind } from "./native";

export const FLASH_EVENT = "kuch:flash";

export function canVibrate(): boolean {
  if (isNativeApp()) return true;
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

/** Ekranni qisqa yonib-o'chirish (iOS'da tebranish o'rniga). `FlashOverlay` tinglaydi. */
export function flash() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(FLASH_EVENT));
}

function hapticKindForPattern(pattern: number | number[]): NativeHapticKind {
  if (Array.isArray(pattern)) {
    return pattern.length >= 3 ? "success" : "warning";
  }
  return pattern >= 250 ? "heavy" : pattern >= 100 ? "medium" : "light";
}

/** Native ilovada yengil teginish tebranishi (set tasdiqlash / tugma bosish). */
export function tapHaptic(kind: NativeHapticKind = "light") {
  nativeHaptic(kind);
}

/** Tebranish; native ilovada @capacitor/haptics, brauzerda navigator.vibrate, aks holda vizual flash. */
export function buzz(pattern: number | number[]) {
  if (nativeHaptic(hapticKindForPattern(pattern))) return;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      if (navigator.vibrate(pattern)) return;
    } catch {
      /* pastga */
    }
  }
  flash();
}
