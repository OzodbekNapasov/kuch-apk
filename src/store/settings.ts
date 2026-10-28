import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_SETTINGS, pickKnown, type Settings } from "@/data/types";

interface SettingsStore {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      update: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      reset: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: "kuch-settings",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ settings: s.settings }),
      // Yangi sozlamalar qo'shilsa eski saqlanganlar bilan birlashtiriladi.
      merge: (persisted, current) => ({
        ...current,
        settings: pickKnown((persisted as Partial<SettingsStore> | undefined)?.settings),
      }),
    },
  ),
);
