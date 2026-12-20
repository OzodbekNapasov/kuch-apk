"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { dayTitle, isEmptyDay, type Weekday } from "@/data/types";
import { buildSession } from "@/engine/buildSession";
import { estimateDuration } from "@/engine/estimateDuration";
import { createPlayer } from "@/engine/player";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { lookupWith, useLookup, useProgram } from "@/store/program";
import { useSettings } from "@/store/settings";
import { unlockAudio } from "./audio";
import { tashkentToday } from "./date";
import { uid } from "./format";
import { requestNotificationPermissionOnce } from "./native";

/** Toshkent bo'yicha bugungi sana — faqat brauzerda (statik HTML eskirgan sana ko'rsatmasligi uchun). */
export function useToday(): { date: string; weekday: number } | null {
  const [today, setToday] = useState<{ date: string; weekday: number } | null>(null);
  useEffect(() => {
    const update = () =>
      setToday((prev) => {
        const t = tashkentToday();
        return prev && prev.date === t.date ? prev : t;
      });
    update();
    const id = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return today;
}

/** Kun uchun qadamlar va taxminiy davomiylik (sozlamalar va tahrirlangan dastur bilan). */
export function useDayPlan(weekday: Weekday) {
  const day = useProgram((s) => s.program[weekday]);
  const settings = useSettings((s) => s.settings);
  const lookup = useLookup();
  return useMemo(() => {
    const steps = buildSession(day, settings, lookup);
    return { day, steps, seconds: estimateDuration(steps, settings, lookup) };
  }, [day, settings, lookup]);
}

/** "Boshlash": audio unlock (iOS), pleer yaratiladi va darhol ishga tushadi. */
export function useStartWorkout() {
  return useCallback((weekday: Weekday) => {
    unlockAudio();
    requestNotificationPermissionOnce();
    const { program, customExercises } = useProgram.getState();
    const settings = useSettings.getState().settings;
    const history = useHistory.getState().sessions;
    const lookup = lookupWith(customExercises);
    const day = program[weekday];
    if (isEmptyDay(day)) return false;
    const now = Date.now();
    const player = createPlayer({
      id: uid(),
      weekday,
      date: tashkentToday().date,
      title: dayTitle(day),
      steps: buildSession(day, settings, lookup),
      blocks: day.blocks,
      history,
      lookup,
      now,
    });
    const active = useActive.getState();
    active.begin(player);
    active.dispatch({ type: "start", now });
    active.setLive(true);
    return true;
  }, []);
}
