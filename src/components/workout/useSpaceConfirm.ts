"use client";

import { useEffect, useRef } from "react";
import { spaceAction, type SpaceKeyInfo } from "@/lib/keys";

const isEditable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT");

const info = (e: KeyboardEvent): SpaceKeyInfo => ({
  key: e.key,
  repeat: e.repeat,
  editable: isEditable(e.target),
  dialogOpen: document.querySelector('[role="dialog"]') != null,
});

/**
 * Probel — "Bajardim" / "Trisetni tugatdim". Hodisa capture bosqichida ushlanadi va bekor qilinadi:
 * aks holda fokusda qolgan tugma (masalan, takror sonidagi "+") Probeldan yana bosilib ketadi.
 */
export function useSpaceConfirm(onConfirm: () => void, enabled = true) {
  const latest = useRef(onConfirm);
  useEffect(() => {
    latest.current = onConfirm;
  });
  useEffect(() => {
    if (!enabled) return;
    const onDown = (e: KeyboardEvent) => {
      const action = spaceAction(info(e));
      if (action === "pass") return;
      e.preventDefault();
      e.stopPropagation();
      if (action === "confirm") latest.current();
    };
    // Ba'zi brauzerlarda tugma Probel qo'yib yuborilganda bosiladi — keyup ham bekor qilinadi.
    const onUp = (e: KeyboardEvent) => {
      if (spaceAction({ ...info(e), repeat: true }) === "pass") return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    return () => {
      window.removeEventListener("keydown", onDown, true);
      window.removeEventListener("keyup", onUp, true);
    };
  }, [enabled]);
}
