import { WEEKDAYS, pickKnown, type Settings } from "@/data/types";
import type { HistoryData } from "@/store/history";
import type { ProgramData } from "@/store/program";

export const BACKUP_APP = "kuch";
export const BACKUP_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  settings: Settings;
  history: HistoryData;
  program: ProgramData;
}

export function makeBackup(
  data: { settings: Settings; history: HistoryData; program: ProgramData },
  now = new Date(),
): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    settings: data.settings,
    history: {
      sessions: data.history.sessions,
      bodyWeight: data.history.bodyWeight,
      videoLinks: data.history.videoLinks,
      ratings: data.history.ratings,
    },
    program: { program: data.program.program, customExercises: data.program.customExercises },
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** JSON matnni tekshirib Backup qaytaradi; xato bo'lsa o'zbekcha xabar bilan Error tashlaydi. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Fayl JSON formatida emas.");
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) throw new Error("Bu fayl \"Kuch\" ilovasining nusxasi emas.");
  if (typeof raw.version !== "number" || raw.version > BACKUP_VERSION) {
    throw new Error("Nusxa versiyasi qo'llab-quvvatlanmaydi.");
  }
  const h = raw.history;
  if (!isObj(h) || !Array.isArray(h.sessions) || !Array.isArray(h.bodyWeight)) {
    throw new Error("Tarix ma'lumotlari buzilgan.");
  }
  const p = raw.program;
  if (!isObj(p) || !isObj(p.program) || !WEEKDAYS.every((wd) => isObj((p.program as Record<string, unknown>)[wd]))) {
    throw new Error("Dastur ma'lumotlari buzilgan.");
  }
  return {
    app: BACKUP_APP,
    version: raw.version,
    exportedAt: String(raw.exportedAt ?? ""),
    settings: pickKnown(isObj(raw.settings) ? (raw.settings as Partial<Settings>) : undefined),
    history: {
      sessions: h.sessions as HistoryData["sessions"],
      bodyWeight: h.bodyWeight as HistoryData["bodyWeight"],
      videoLinks: isObj(h.videoLinks) ? (h.videoLinks as Record<string, string>) : {},
      // Eski nusxalarda baholar yo'q; faqat to'g'ri qiymatlar olinadi.
      ratings: isObj(h.ratings)
        ? Object.fromEntries(Object.entries(h.ratings).filter(([, v]) => v === "like" || v === "dislike")) as HistoryData["ratings"]
        : {},
    },
    program: {
      program: p.program as ProgramData["program"],
      customExercises: isObj(p.customExercises) ? (p.customExercises as ProgramData["customExercises"]) : {},
    },
  };
}

export function backupFileName(date: string) {
  return `kuch-nusxa-${date}.json`;
}
