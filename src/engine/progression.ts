import type { Block, Exercise, Prescription, Program, SessionLog, Weekday } from "@/data/types";
import { WEEKDAYS, isEasyBlock } from "@/data/types";
import { defaultLookup, type ExerciseLookup } from "./buildSession";

export const PROGRESSION_HINT =
  "Qiyinlashtirish vaqti: tushishni 3–4 soniyaga sekinlashtiring, qalinroq rezina qo'shing yoki aylanish qo'shing.";

/** Diapazonning yuqori chegarasi (maks/chegara yo'q bo'lsa undefined). */
function topOf(p: Prescription, ex?: Exercise): number | undefined {
  if (p.toFailure) return undefined;
  if (ex?.measure === "time") return p.secondsMax ?? p.secondsMin;
  return p.repsMax ?? p.repsMin;
}

/**
 * Oxirgi 2 ta (shu mashq bajarilgan) sessiyada barcha aylanishlarda (va har tomonda)
 * yuqori chegaraga yetilgan bo'lsa → true.
 */
export function needsProgression(
  p: Prescription,
  rounds: number,
  sessions: SessionLog[],
  lookup: ExerciseLookup = defaultLookup,
): boolean {
  const ex = lookup(p.exerciseId);
  const top = topOf(p, ex);
  if (top == null) return false;
  const expectedSets = rounds * (ex?.perSide ? 2 : 1);
  const recent = [...sessions]
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((s) => s.sets.filter((x) => x.exerciseId === p.exerciseId))
    .filter((sets) => sets.length > 0)
    .slice(0, 2);
  if (recent.length < 2) return false;
  return recent.every(
    (sets) => sets.length >= expectedSets && sets.every((x) => (x.reps ?? x.seconds ?? 0) >= top),
  );
}

export interface ProgressionItem {
  weekday: Weekday;
  blockId: string;
  exerciseId: string;
}

/** Bosh sahifa uchun: dasturdagi qiyinlashtirish kerak bo'lgan mashqlar (takrorsiz). */
export function progressionList(
  program: Program,
  sessions: SessionLog[],
  lookup: ExerciseLookup = defaultLookup,
): ProgressionItem[] {
  const out: ProgressionItem[] = [];
  const seen = new Set<string>();
  for (const wd of WEEKDAYS) {
    for (const b of program[wd].blocks as Block[]) {
      if (isEasyBlock(b)) continue;
      for (const p of b.items) {
        if (seen.has(p.exerciseId)) continue;
        if (needsProgression(p, b.rounds, sessions, lookup)) {
          seen.add(p.exerciseId);
          out.push({ weekday: wd, blockId: b.id, exerciseId: p.exerciseId });
        }
      }
    }
  }
  return out;
}
