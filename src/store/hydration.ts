"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { useActive } from "./activeSession";
import { useHistory } from "./history";
import { useProgram } from "./program";
import { useSettings } from "./settings";
import { useSync } from "./sync";

const useHydratedStore = create<{ hydrated: boolean }>(() => ({ hydrated: false }));

export const useHydrated = () => useHydratedStore((s) => s.hydrated);

/** Barcha store'larni localStorage'dan bir marta tiklaydi (SSR HTML bilan mos kelishi uchun effekt ichida). */
export function useRehydrateStores() {
  useEffect(() => {
    if (useHydratedStore.getState().hydrated) return;
    Promise.all([
      useSettings.persist.rehydrate(),
      useHistory.persist.rehydrate(),
      useProgram.persist.rehydrate(),
      useActive.persist.rehydrate(),
      useSync.persist.rehydrate(),
    ]).finally(() => useHydratedStore.setState({ hydrated: true }));
  }, []);
}
