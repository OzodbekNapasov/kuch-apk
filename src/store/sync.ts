import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { EMPTY_TOMBSTONES, type Tombstones } from "@/engine/syncMerge";

export type SyncStatus = "off" | "idle" | "syncing" | "ok" | "offline" | "error";

/** Sukut bo'yicha shaxsiy bulutli sinxronlash kodi (foydalanuvchi alohida kod kiritmasa ham onlayn ishlaydi) */
export const DEFAULT_SYNC_CODE = "KUCH2O26777777777777777777777777";

export interface SyncData {
  /** Sinxronlash kodi (32 belgi); null — bulutli saqlash o'chiq */
  code: string | null;
  /** Foydalanuvchi shu qurilmada bulutli saqlashni qo'lda o'chirgan (qayta yuklashda avtomatik yoqilmaydi) */
  disabled: boolean;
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
      code: DEFAULT_SYNC_CODE,
      disabled: false,
      etag: null,
      localUpdatedAt: 0,
      lastSyncedAt: null,
      tombstones: EMPTY_TOMBSTONES,
      status: "idle",
      error: null,
    }),
    {
      name: "kuch-sync",
      // v3: disabled bayrog'i — foydalanuvchi o'chirsa sahifa yangilanganda qayta yoqilmaydi
      version: 3,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      migrate: (persisted) => {
        const p = persisted as Partial<SyncData> | undefined;
        const disabled = Boolean(p?.disabled);
        const code = disabled ? null : (p?.code || DEFAULT_SYNC_CODE);
        return {
          code,
          disabled,
          etag: p?.etag ?? null,
          localUpdatedAt: p?.localUpdatedAt ?? 0,
          lastSyncedAt: p?.lastSyncedAt ?? null,
          tombstones: {
            ...EMPTY_TOMBSTONES,
            ...(p?.tombstones ?? {}),
          },
          status: code ? "idle" : "off",
          error: null,
        };
      },
      partialize: (s): SyncData => ({
        code: s.code,
        disabled: s.disabled,
        etag: s.etag,
        localUpdatedAt: s.localUpdatedAt,
        lastSyncedAt: s.lastSyncedAt,
        tombstones: s.tombstones,
      }),
      onRehydrateStorage: () => (s) => {
        if (!s) return;
        if (s.disabled) {
          useSync.setState({ code: null, status: "off" });
        } else if (!s.code) {
          useSync.setState({ code: DEFAULT_SYNC_CODE, status: "idle" });
        } else {
          useSync.setState({ status: "idle" });
        }
      },
    },
  ),
);
