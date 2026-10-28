import type { Prescription, SessionLog, SetLog, Side } from "@/data/types";
import { addDays, daysBetween, mondayOf } from "@/lib/date";

const sortedDesc = (sessions: SessionLog[]) => [...sessions].sort((a, b) => b.startedAt - a.startedAt);

const valueOf = (s: SetLog) => s.reps ?? s.seconds ?? 0;

/** Oxirgi sessiyadagi shu mashq setlari (eng yangi sessiya birinchi). */
export function lastSetsFor(exerciseId: string, sessions: SessionLog[], excludeId?: string): SetLog[] {
  for (const s of sortedDesc(sessions)) {
    if (s.id === excludeId) continue;
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId);
    if (sets.length) return sets;
  }
  return [];
}

/** "O'tgan safar" qiymati: o'sha aylanish/tomon bo'lsa o'shani, bo'lmasa oxirgi sessiyadagi maksimum. */
export function lastResult(
  exerciseId: string,
  sessions: SessionLog[],
  round?: number,
  side?: Side,
  excludeId?: string,
): number | undefined {
  const sets = lastSetsFor(exerciseId, sessions, excludeId);
  if (!sets.length) return undefined;
  const exact = sets.find((x) => x.round === round && (x.side ?? undefined) === side);
  if (exact) return valueOf(exact);
  return Math.max(...sets.map(valueOf));
}

/** Qaytarishlar uchun standart qiymat: o'tgan safargi yoki diapazon o'rtasi. */
export function defaultReps(p: Prescription, last?: number): number {
  if (last != null && last > 0) return last;
  if (p.repsMin != null && p.repsMax != null) return Math.round((p.repsMin + p.repsMax) / 2);
  return p.repsMin ?? p.repsMax ?? 10;
}

/** Vaqtli mashq uchun maqsad: o'tgan safargi (diapazonga qisilgan) yoki minimum. */
export function defaultSeconds(p: Prescription, last?: number): number {
  const min = p.secondsMin ?? p.secondsMax ?? 30;
  const max = p.secondsMax ?? min;
  if (last == null) return min;
  return Math.min(max, Math.max(min, last));
}

/** Mashq bo'yicha shaxsiy rekord (bitta setdagi maksimum). */
export function personalBest(exerciseId: string, sessions: SessionLog[], excludeId?: string): number | undefined {
  let best: number | undefined;
  for (const s of sessions) {
    if (s.id === excludeId) continue;
    for (const x of s.sets) {
      if (x.exerciseId !== exerciseId) continue;
      const v = valueOf(x);
      if (best == null || v > best) best = v;
    }
  }
  return best;
}

/** Sessiyadagi yangi rekordlar (oldingi eng yaxshidan oshgan): exerciseId → yangi qiymat. */
export function newRecords(session: SessionLog, history: SessionLog[]): Record<string, number> {
  const out: Record<string, number> = {};
  const ids = [...new Set(session.sets.map((x) => x.exerciseId))];
  for (const id of ids) {
    const cur = Math.max(...session.sets.filter((x) => x.exerciseId === id).map(valueOf));
    const prev = personalBest(id, history, session.id);
    // Birinchi marta bajarilgan mashq "rekord" sanalmaydi — solishtirish uchun oldingi natija kerak.
    if (cur > 0 && prev != null && cur > prev) out[id] = cur;
  }
  return out;
}

/** Mashq grafigi uchun: har sessiya bo'yicha jami va maksimum. */
export function exerciseSeries(exerciseId: string, sessions: SessionLog[]) {
  return [...sessions]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((s) => {
      const sets = s.sets.filter((x) => x.exerciseId === exerciseId);
      if (!sets.length) return null;
      const vals = sets.map(valueOf);
      return { date: s.date, total: vals.reduce((a, b) => a + b, 0), max: Math.max(...vals) };
    })
    .filter((x): x is { date: string; total: number; max: number } => x !== null);
}

/** Haftalik hajm (jami setlar) — oxirgi `weeks` hafta, eskisidan yangisiga. */
export function weeklyVolume(sessions: SessionLog[], today: string, weeks = 8) {
  const thisMon = mondayOf(today);
  return Array.from({ length: weeks }, (_, i) => {
    const mon = addDays(thisMon, -7 * (weeks - 1 - i));
    const sets = sessions
      .filter((s) => mondayOf(s.date) === mon)
      .reduce((n, s) => n + s.sets.length, 0);
    return { week: mon, sets };
  });
}

export interface WeightLog {
  date: string;
  kg: number;
}

/** Oxirgi 28 kun bo'yicha chiziqli regressiya → kg/hafta. Kamida 2 nuqta va 7 kunlik oraliq kerak. */
export function weightTrendPerWeek(logs: WeightLog[], today: string): number | undefined {
  const pts = logs.filter((l) => {
    const d = daysBetween(l.date, today);
    return d >= 0 && d < 28;
  });
  if (pts.length < 2) return undefined;
  const xs = pts.map((p) => -daysBetween(p.date, today));
  const span = Math.max(...xs) - Math.min(...xs);
  if (span < 7) return undefined;
  const ys = pts.map((p) => p.kg);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i] - my);
    den += (x - mx) ** 2;
  });
  if (den === 0) return undefined;
  return (num / den) * 7;
}

/**
 * 3 hafta ketma-ket vazn oshmadimi?
 * Haftalar: 0 = oxirgi 7 kun, 1 = 8–14 kun oldin, ... 3 = 22–28 kun oldin.
 * 0- va 3-haftada ma'lumot bo'lishi shart. Shu 3 hafta ichida haftalik o'rtacha vazn
 * boshlang'ich haftadan `minGain` kg dan ko'proq oshmagan bo'lsa — true
 * (tarozi shovqini ±0,1 kg bo'lgani uchun har haftalik solishtirish o'rniga sof o'sish olinadi).
 */
export function weightStalled(logs: WeightLog[], today: string, minGain = 0.2): boolean {
  const avgs: (number | undefined)[] = [0, 1, 2, 3].map((w) => {
    const inWeek = logs.filter((l) => {
      const d = daysBetween(l.date, today);
      return d >= w * 7 && d < (w + 1) * 7;
    });
    return inWeek.length ? inWeek.reduce((a, b) => a + b.kg, 0) / inWeek.length : undefined;
  });
  const base = avgs[3];
  if (avgs[0] == null || base == null) return false;
  return avgs.slice(0, 3).every((a) => a == null || a - base < minGain);
}

/** "+0,3 kg/hafta" */
export function formatTrend(kgPerWeek: number): string {
  const sign = kgPerWeek > 0 ? "+" : kgPerWeek < 0 ? "−" : "";
  return `${sign}${Math.abs(kgPerWeek).toFixed(1).replace(".", ",")} kg/hafta`;
}
