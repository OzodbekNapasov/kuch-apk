import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { playerReducer, type PlayerAction, type PlayerState } from "@/engine/player";

interface ActiveStore {
  player: PlayerState | null;
  /** Shu sahifa yuklanishida boshlangan/davom ettirilgan (saqlanmaydi). false bo'lsa "Davom ettirasizmi?" so'raladi. */
  live: boolean;
  begin: (p: PlayerState) => void;
  dispatch: (a: PlayerAction) => void;
  setLive: (v: boolean) => void;
  clear: () => void;
}

/** Joriy mashg'ulot holati — har o'zgarishda localStorage'ga yoziladi (reducer o'zgarmasa yozilmaydi). */
export const useActive = create<ActiveStore>()(
  persist(
    (set, get) => ({
      player: null,
      live: false,
      begin: (p) => set({ player: p }),
      setLive: (live) => set({ live }),
      dispatch: (a) => {
        const cur = get().player;
        if (!cur) return;
        const next = playerReducer(cur, a);
        if (next !== cur) set({ player: next });
      },
      clear: () => set({ player: null, live: false }),
    }),
    {
      name: "kuch-active",
      // v2: eski (isinishli) tugallanmagan mashg'ulot tashlab yuboriladi
      version: 2,
      migrate: () => ({ player: null }),
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ player: s.player }),
    },
  ),
);
