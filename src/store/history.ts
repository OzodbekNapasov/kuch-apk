import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BodyWeightLog, SessionLog } from "@/data/types";
import type { Rating, Ratings } from "@/engine/ratings";

export interface HistoryData {
  sessions: SessionLog[];
  bodyWeight: BodyWeightLog[];
  /** exerciseId → foydalanuvchi saqlagan YouTube havolasi */
  videoLinks: Record<string, string>;
  /** exerciseId → "like" | "dislike" (yoqqan / yoqmagan mashqlar) */
  ratings: Ratings;
}

interface HistoryStore extends HistoryData {
  saveSession: (s: SessionLog) => void;
  deleteSession: (id: string) => void;
  setWeight: (log: BodyWeightLog) => void;
  deleteWeight: (date: string) => void;
  setVideoLink: (exerciseId: string, url: string | null) => void;
  setRating: (exerciseId: string, rating: Rating | null) => void;
  replaceAll: (data: HistoryData) => void;
}

export const EMPTY_HISTORY: HistoryData = { sessions: [], bodyWeight: [], videoLinks: {}, ratings: {} };

export const useHistory = create<HistoryStore>()(
  persist(
    (set) => ({
      ...EMPTY_HISTORY,
      saveSession: (s) =>
        set((st) => ({
          sessions: [...st.sessions.filter((x) => x.id !== s.id), s].sort((a, b) => a.startedAt - b.startedAt),
        })),
      deleteSession: (id) => set((st) => ({ sessions: st.sessions.filter((x) => x.id !== id) })),
      setWeight: (log) =>
        set((st) => ({
          bodyWeight: [...st.bodyWeight.filter((x) => x.date !== log.date), log].sort((a, b) =>
            a.date.localeCompare(b.date),
          ),
        })),
      deleteWeight: (date) => set((st) => ({ bodyWeight: st.bodyWeight.filter((x) => x.date !== date) })),
      setVideoLink: (exerciseId, url) =>
        set((st) => {
          const videoLinks = { ...st.videoLinks };
          if (url) videoLinks[exerciseId] = url;
          else delete videoLinks[exerciseId];
          return { videoLinks };
        }),
      setRating: (exerciseId, rating) =>
        set((st) => {
          const ratings = { ...st.ratings };
          if (rating) ratings[exerciseId] = rating;
          else delete ratings[exerciseId];
          return { ratings };
        }),
      replaceAll: (data) => set({ ...EMPTY_HISTORY, ...data }),
    }),
    {
      name: "kuch-history",
      // v2: mashq baholari (like / dislike)
      version: 2,
      migrate: (persisted) => ({ ...EMPTY_HISTORY, ...(persisted as Partial<HistoryData>) }),
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ sessions: s.sessions, bodyWeight: s.bodyWeight, videoLinks: s.videoLinks, ratings: s.ratings }),
    },
  ),
);
