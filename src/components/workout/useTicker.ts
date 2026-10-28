"use client";

import { useEffect } from "react";
import { stepRemaining, trisetGroup } from "@/engine/player";
import { endSignal, VIBRATION } from "@/engine/signals";
import { playCountdown, playSignal } from "@/lib/audio";
import { buzz } from "@/lib/haptics";
import { useActive } from "@/store/activeSession";
import { useSettings } from "@/store/settings";

/**
 * Pleer "yuragi": har 250 ms da (va sahifa qayta ko'ringanda) qolgan vaqtni Date.now() bo'yicha tekshiradi.
 * Oxirgi 3 soniyada qisqa "tik", 0 da tugash signali (boshla / vaqt tugadi / yakun) + tebranish,
 * taymerli qadam tugasa — keyingisiga o'tadi.
 * Sekundlarni sanamaydi, shuning uchun ekran bloklanib qaytganda ham vaqt to'g'ri bo'ladi.
 */
export function useTicker() {
  useEffect(() => {
    let lastBeepKey = "";

    const check = () => {
      const { player, dispatch } = useActive.getState();
      if (!player || player.status !== "running") return;
      // Triset oynasida taymer ko'rsatilmaydi (vaqtli mashq ham qo'lda yakunlanadi) — yashirin "3-2-1" chalinmasin.
      if (trisetGroup(player)) return;
      const now = Date.now();
      const rem = stepRemaining(player, now);
      if (rem == null) return;
      const { sound, volume, vibration } = useSettings.getState().settings;
      const sec = Math.ceil(rem);
      if (rem > 0 && sec >= 1 && sec <= 3) {
        const key = `${player.currentStepIndex}:${sec}`;
        if (key !== lastBeepKey) {
          lastBeepKey = key;
          if (sound) playCountdown(volume);
        }
        return;
      }
      if (rem <= 0) {
        const before = player.currentStepIndex;
        dispatch({ type: "tick", now });
        const after = useActive.getState().player;
        if (after && after.currentStepIndex !== before) {
          // Juda eski (masalan, telefon uzoq bloklangan) tugashlar uchun signal bermaymiz.
          if (rem > -5) {
            const kind = endSignal(after);
            if (sound) playSignal(kind, volume);
            if (vibration) buzz(VIBRATION[kind]);
          }
        }
      }
    };

    const id = window.setInterval(check, 250);
    const onVis = () => {
      if (document.visibilityState === "visible") check();
      else useActive.getState().dispatch({ type: "touch", now: Date.now() });
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onVis);
    };
  }, []);
}
