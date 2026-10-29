import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { EMPTY_TOMBSTONES, type Tombstones } from "@/engine/syncMerge";

export type SyncStatus = "off" | "idle" | "syncing" | "ok" | "offline" | "error";

export interface SyncData {
  /** Sinxronlash kodi (32 belgi); null — bulutli saqlash o'chiq */
  code: string | null;
  /** Bulutdagi hujjatning oxirgi ma'lum ETag'i */
  etag: string | null;
  /** Shu qurilmadagi ma'lumotning oxirgi o'zgarish vaqti (ms) */
  localUpdatedAt: number;
  lastSyncedAt: number | null;
  tombstones: Tombstones;
}

interface SyncStore extends SyncData {
  status: SyncStatus;
  error: string | null;
}

export const useSync = create<SyncStore>()(
  persist(
    (): SyncStore => ({
      code: null,
      etag: null,
      localUpdatedAt: 0,
      lastSyncedAt: null,
      tombstones: EMPTY_TOMBSTONES,
      status: "off",
      error: null,
    }),
    {
      name: "kuch-sync",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s): SyncData => ({
        code: s.code,
        etag: s.etag,
        localUpdatedAt: s.localUpdatedAt,
        lastSyncedAt: s.lastSyncedAt,
        tombstones: s.tombstones,
      }),
      onRehydrateStorage: () => (s) => {
        if (s) useSync.setState({ status: s.code ? "idle" : "off" });
      },
    },
  ),
);
