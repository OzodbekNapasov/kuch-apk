import type { YouTubeRef } from "@/lib/youtube";

export type Equipment = "gantel" | "rezina" | "tana_vazni" | "stul" | "devor";
export type Measure = "reps" | "time";
/** 1 = Dushanba, 3 = Chorshanba, 4 = Payshanba, 6 = Shanba */
export type Weekday = 1 | 3 | 4 | 6;
export const WEEKDAYS: Weekday[] = [1, 3, 4, 6];

export type ExerciseCategory = "main" | "warmup" | "stretch";

export type Animation =
  | { type: "frames"; frames: string[] }
  | { type: "svg"; component: string };

export interface Exercise {
  id: string; // "goblet-squat"
  nameUz: string;
  nameEn: string; // YouTube qidiruv uchun
  category: ExerciseCategory;
  measure: Measure;
  muscles: string[];
  equipment: Equipment[];
  perSide: boolean; // "har oyoqqa / har qo'lga"
  /** perSide yorlig'i: "har oyoqqa" / "har qo'lga" / "har tomonga" (standart — tomon) */
  sideLabel?: "oyoq" | "qo'l" | "tomon";
  tempo?: string; // "3-1-1" (tushish-pauza-ko'tarish, soniyada)
  cues: string[]; // texnika
  mistakes: string[];
  breathing: string;
  /** Internet bo'lsa: harakat ko'rinishi sifatida takrorlanadigan qisqa demo video (src/data/videos.ts). */
  video?: YouTubeRef;
  /** Lokal yuklab olingan demo video (public/videos/<id>.mp4) — internetsiz ham lahzada ishlaydi. */
  localVideo?: string;
  animation: Animation;
}

/** Kutubxonadagi xom ta'rif — animatsiya manifest asosida keyin qo'shiladi. */
export type ExerciseDef = Omit<Exercise, "animation">;

export interface Prescription {
  exerciseId: string;
  /** reps uchun; "maks" bo'lsa repsMax = undefined, toFailure = true */
  repsMin?: number;
  repsMax?: number;
  toFailure?: boolean;
  /** time uchun */
  secondsMin?: number;
  secondsMax?: number;
  /** Mashqning standart tempidan ustun turadi */
  tempo?: string;
  /** Trisetdagi o'rni — qaysi muskul guruhi uchun ("Yelka", "Orqa", ...) */
  focus?: string;
}

export type BlockKind = "warmup" | "triset" | "straight" | "cooldown";

export interface Block {
  id: string;
  kind: BlockKind;
  title: string;
  rounds: number;
  items: Prescription[];
  /** Aylanishlar/setlar orasidagi damni sozlamadan ustun qo'yish (masalan bilak setlari uchun 60 s). */
  restSeconds?: number;
  /** Blok uchun eslatma (dastur muallifidan) — kun sahifasida va dam paytida ko'rsatiladi. */
  note?: string;
}

/** Qizish va cho'zilish — vaqt bo'yicha, yengil bloklar (progressiya va hajmga kirmaydi). */
export const isEasyBlock = (b: Pick<Block, "kind">) => b.kind === "warmup" || b.kind === "cooldown";

export interface WorkoutDay {
  weekday: Weekday;
  title: string; // "Ko'krak + orqa + triceps"
  blocks: Block[];
}

export type Program = Record<Weekday, WorkoutDay>;

/** Kunda bajariladigan birorta ham mashq yo'qmi? */
export const isEmptyDay = (day: WorkoutDay) => day.blocks.every((b) => b.items.length === 0 || b.rounds <= 0);

/** Kun nomi (mashqlar kiritilmagan bo'lsa — shu haqda yozuv). */
export const dayTitle = (day: WorkoutDay) => day.title || (isEmptyDay(day) ? "Mashqlar hali kiritilmagan" : "Mashg'ulot");

export type Side = "chap" | "o'ng";

/** Mashg'ulot dvigateli uchun "tekislangan" qadamlar */
export type Step =
  | { kind: "prepare"; seconds: number; next: Prescription; blockId: string }
  | {
      kind: "work";
      blockId: string;
      blockIndex: number;
      round: number; // 1 dan boshlanadi
      index: number; // blok ichidagi mashq tartibi, 0 dan
      side?: Side;
      p: Prescription;
    }
  | { kind: "transition"; seconds: number; next: Prescription; blockId: string }
  | {
      kind: "rest";
      seconds: number;
      reason: "round" | "block";
      blockId: string;
      next?: Prescription;
    }
  | { kind: "done" };

export type StepKind = Step["kind"];

export interface Settings {
  restRoundSec: number; // aylanishlar orasidagi dam
  restBlockSec: number; // bloklar orasidagi dam
  transitionSec: number; // triset ichidagi o'tish
  prepareSec: number; // vaqtli mashqdan oldin tayyorlanish
  stretchTransitionSec: number; // qizish va cho'zilishdagi harakatlar orasidagi o'tish
  sound: boolean;
  volume: number; // 0..1
  vibration: boolean;
  voice: boolean; // ovozli sanash / keyingi mashq nomini o'qish
  theme: "system" | "dark" | "light";
  /** Desktop: chap yon menyu yig'ilgan (faqat ikonkalar) */
  sidebarCollapsed: boolean;
  /** Android / mobil ilova: Du/Ch/Pa/Sh kunlari eslatma */
  reminderEnabled: boolean;
  reminderHour: number; // 0..23
  reminderMinute: number; // 0..59
}

export const DEFAULT_SETTINGS: Settings = {
  restRoundSec: 90,
  restBlockSec: 120,
  transitionSec: 10,
  prepareSec: 3,
  stretchTransitionSec: 5,
  sound: true,
  volume: 0.7,
  vibration: true,
  voice: false,
  theme: "system",
  sidebarCollapsed: false,
  reminderEnabled: false,
  reminderHour: 19,
  reminderMinute: 0,
};

/** Faqat ma'lum kalitlar olinadi (eski, o'chirilgan sozlamalar tashlanadi), yo'qlari — standart. */
export function pickKnown(s: Partial<Settings> | undefined): Settings {
  const out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (s && s[k] !== undefined && typeof s[k] === typeof DEFAULT_SETTINGS[k]) (out as Record<string, unknown>)[k] = s[k];
  }
  return out;
}

export interface SetLog {
  exerciseId: string;
  date: string; // YYYY-MM-DD (Toshkent)
  blockId?: string;
  round: number;
  side?: Side;
  reps?: number;
  seconds?: number;
}

export interface SessionLog {
  id: string;
  date: string;
  weekday: Weekday;
  startedAt: number;
  endedAt: number;
  sets: SetLog[];
  completed: boolean;
  rpe?: number;
  note?: string;
}

export interface BodyWeightLog {
  date: string;
  kg: number;
}
