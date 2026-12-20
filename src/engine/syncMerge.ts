import type { BodyWeightLog, SessionLog } from "@/data/types";
import type { Backup } from "@/lib/backup";

/** O'chirilgan yozuvlar belgisi — boshqa qurilmadan qayta "tirilib" kelmasligi uchun. */
export interface Tombstones {
  sessions: string[]; // SessionLog.id
  weights: string[]; // BodyWeightLog.date
  videoLinks?: string[]; // exerciseId
  ratings?: string[]; // exerciseId
}

/** Bulutda saqlanadigan hujjat: zaxira nusxa formati + oxirgi o'zgarish vaqti + o'chirish belgilari. */
export type SyncDoc = Backup & { updatedAt: number; tombstones: Tombstones };

export const EMPTY_TOMBSTONES: Tombstones = { sessions: [], weights: [], videoLinks: [], ratings: [] };

const uniq = (xs: string[]) => [...new Set(xs)];

/** Kalit bo'yicha birlashtirish: ikkalasida bo'lsa — `prefer` tanlaydi. */
function unionBy<T>(a: T[], b: T[], key: (x: T) => string, prefer: (x: T, y: T) => T): T[] {
  const map = new Map<string, T>();
  for (const x of a) map.set(key(x), x);
  for (const y of b) {
    const k = key(y);
    const x = map.get(k);
    map.set(k, x ? prefer(x, y) : y);
  }
  return [...map.values()];
}

function mergeRecord<V>(
  older: Record<string, V>,
  newer: Record<string, V>,
  dead: Set<string>,
  newerDead: Set<string>,
): Record<string, V> {
  const merged: Record<string, V> = { ...older, ...newer };
  for (const k of dead) {
    // Agar yangiroq qurilmada qayta qo'shilgan bo'lsa — saqlanadi; aks holda o'chiriladi.
    if (!(k in newer) || newerDead.has(k)) delete merged[k];
  }
  return merged;
}

/**
 * Ikki qurilma hujjatini birlashtiradi (sof funksiya):
 * - mashg'ulotlar va tana vazni — birlashma (o'chirilganlar chiqariladi); bir xil yozuvdan — yangirog'i;
 * - dastur, sozlamalar, video havolalar, baholar — oxirgi o'zgartirilgan hujjatniki (baholar/havolalar kalit bo'yicha ustiga, o'chirilganlari chiqariladi);
 * - updatedAt — kattasi.
 */
export function mergeDocs(local: SyncDoc, remote: SyncDoc): SyncDoc {
  const localNewer = local.updatedAt >= remote.updatedAt;
  const newer = localNewer ? local : remote;
  const older = localNewer ? remote : local;

  const newerDeadV = new Set(newer.tombstones.videoLinks ?? []);
  const newerDeadR = new Set(newer.tombstones.ratings ?? []);
  const deadV = new Set(uniq([...(local.tombstones.videoLinks ?? []), ...(remote.tombstones.videoLinks ?? [])]));
  const deadR = new Set(uniq([...(local.tombstones.ratings ?? []), ...(remote.tombstones.ratings ?? [])]));

  const videoLinks = mergeRecord(older.history.videoLinks, newer.history.videoLinks, deadV, newerDeadV);
  const ratings = mergeRecord(older.history.ratings, newer.history.ratings, deadR, newerDeadR);

  const tombstones: Tombstones = {
    sessions: uniq([...local.tombstones.sessions, ...remote.tombstones.sessions]),
    weights: uniq([...local.tombstones.weights, ...remote.tombstones.weights]),
    videoLinks: [...deadV].filter((k) => !(k in videoLinks)),
    ratings: [...deadR].filter((k) => !(k in ratings)),
  };
  const deadS = new Set(tombstones.sessions);
  const deadW = new Set(tombstones.weights);

  const sessions = unionBy<SessionLog>(older.history.sessions, newer.history.sessions, (s) => s.id, (x, y) =>
    (y.endedAt ?? 0) >= (x.endedAt ?? 0) ? y : x,
  )
    .filter((s) => !deadS.has(s.id))
    .sort((a, b) => a.startedAt - b.startedAt);
  const bodyWeight = unionBy<BodyWeightLog>(older.history.bodyWeight, newer.history.bodyWeight, (w) => w.date, (_x, y) => y)
    .filter((w) => !deadW.has(w.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    ...newer,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    tombstones,
    history: {
      sessions,
      bodyWeight,
      videoLinks,
      ratings,
    },
  };
}

/** Ma'lumot qismi bir xilmi (vaqt belgilari va eksport sanasidan tashqari). */
export function sameData(a: SyncDoc, b: SyncDoc): boolean {
  const pick = (d: SyncDoc) => JSON.stringify([d.settings, d.history, d.program, d.tombstones]);
  return pick(a) === pick(b);
}

/** Store o'zgarishidan o'chirilgan yozuvlarni aniqlash: oldin bor edi, endi yo'q. */
export function removedKeys(before: string[], after: string[]): string[] {
  const now = new Set(after);
  return before.filter((k) => !now.has(k));
}
