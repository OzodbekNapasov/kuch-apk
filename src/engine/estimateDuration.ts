import type { Exercise, Prescription, Settings, Step } from "@/data/types";
import { defaultLookup, type ExerciseLookup } from "./buildSession";

export const SECONDS_PER_REP = 3;
export const TO_FAILURE_SECONDS = 40;

const mid = (a?: number, b?: number) => {
  if (a == null && b == null) return 0;
  if (a == null) return b!;
  if (b == null) return a;
  return (a + b) / 2;
};

/** "3-1-1" → 5. Noto'g'ri format bo'lsa undefined. */
export function tempoSeconds(tempo?: string): number | undefined {
  if (!tempo) return undefined;
  const parts = tempo.split(/[-:/]/).map((x) => Number(x.trim()));
  if (parts.length === 0 || parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  const sum = parts.reduce((a, b) => a + b, 0);
  return sum > 0 ? sum : undefined;
}

/** Bitta ish qadamining taxminiy davomiyligi (soniya). */
export function workSeconds(p: Prescription, ex: Exercise | undefined): number {
  if (ex?.measure === "time" || (p.secondsMin != null && p.repsMin == null && !p.toFailure)) {
    return mid(p.secondsMin, p.secondsMax);
  }
  if (p.toFailure) return TO_FAILURE_SECONDS;
  const perRep = tempoSeconds(p.tempo ?? ex?.tempo) ?? SECONDS_PER_REP;
  return mid(p.repsMin, p.repsMax) * perRep;
}

/** Qadamlar ro'yxatining taxminiy umumiy davomiyligi (soniya, sof funksiya). */
export function estimateDuration(
  steps: Step[],
  // Imzo spetsifikatsiyaga mos: sozlamalar qadamlarga allaqachon singdirilgan.
  _settings?: Settings,
  lookup: ExerciseLookup = defaultLookup,
): number {
  let total = 0;
  for (const s of steps) {
    switch (s.kind) {
      case "prepare":
      case "transition":
      case "rest":
        total += s.seconds;
        break;
      case "work":
        total += workSeconds(s.p, lookup(s.p.exerciseId));
        break;
      case "done":
        break;
    }
  }
  return Math.round(total);
}

export const toMinutes = (seconds: number) => Math.round(seconds / 60);
