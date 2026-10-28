import { describe, expect, it } from "vitest";
import { FX_PROGRAM, fxLookup } from "./testFixtures";
import type { SessionLog, SetLog } from "@/data/types";
import { needsProgression as needsProgressionRaw, progressionList } from "./progression";

const needsProgression = (p: Parameters<typeof needsProgressionRaw>[0], rounds: number, h: Parameters<typeof needsProgressionRaw>[2]) =>
  needsProgressionRaw(p, rounds, h, fxLookup);
import {
  defaultReps,
  defaultSeconds,
  exerciseSeries,
  lastResult,
  newRecords,
  weeklyVolume,
  weightStalled,
  weightTrendPerWeek,
  formatTrend,
} from "./stats";

let n = 0;
const session = (date: string, sets: Omit<SetLog, "date">[]): SessionLog => ({
  id: `s${++n}`,
  date,
  weekday: 1,
  startedAt: new Date(`${date}T10:00:00Z`).getTime(),
  endedAt: new Date(`${date}T11:00:00Z`).getTime(),
  completed: true,
  sets: sets.map((s) => ({ ...s, date })),
});
const rounds = (id: string, values: number[], perSide = false) =>
  values.flatMap((reps, i) =>
    perSide
      ? [
          { exerciseId: id, round: i + 1, side: "chap" as const, reps },
          { exerciseId: id, round: i + 1, side: "o'ng" as const, reps },
        ]
      : [{ exerciseId: id, round: i + 1, reps }],
  );

const press = { exerciseId: "fx-press", repsMin: 12, repsMax: 15 };

describe("progression", () => {
  it("2 ketma-ket sessiyada barcha aylanishlarda yuqori chegara → true", () => {
    const h = [session("2026-10-12", rounds(press.exerciseId, [15, 15, 15, 15])), session("2026-10-19", rounds(press.exerciseId, [15, 16, 15, 15]))];
    expect(needsProgression(press, 4, h)).toBe(true);
  });

  it("bitta aylanish kam bo'lsa → false", () => {
    const h = [session("2026-10-12", rounds(press.exerciseId, [15, 15, 15, 15])), session("2026-10-19", rounds(press.exerciseId, [15, 15, 14, 15]))];
    expect(needsProgression(press, 4, h)).toBe(false);
  });

  it("faqat bitta sessiya → false; aylanishlar to'liq emas → false", () => {
    expect(needsProgression(press, 4, [session("2026-10-19", rounds(press.exerciseId, [15, 15, 15, 15]))])).toBe(false);
    const h = [session("2026-10-12", rounds(press.exerciseId, [15, 15])), session("2026-10-19", rounds(press.exerciseId, [15, 15]))];
    expect(needsProgression(press, 4, h)).toBe(false);
  });

  it("eng oxirgi 2 sessiya hisoblanadi", () => {
    const h = [
      session("2026-10-05", rounds(press.exerciseId, [12, 12, 12, 12])),
      session("2026-10-12", rounds(press.exerciseId, [15, 15, 15, 15])),
      session("2026-10-19", rounds(press.exerciseId, [15, 15, 15, 15])),
    ];
    expect(needsProgression(press, 4, h)).toBe(true);
  });

  it("perSide: ikkala tomon ham kerak", () => {
    const row = { exerciseId: "fx-row", repsMin: 12, repsMax: 12 };
    const ok = [session("2026-10-12", rounds(row.exerciseId, [12, 12, 12, 12], true)), session("2026-10-19", rounds(row.exerciseId, [12, 12, 12, 12], true))];
    expect(needsProgression(row, 4, ok)).toBe(true);
    const half = [session("2026-10-12", rounds(row.exerciseId, [12, 12, 12, 12])), session("2026-10-19", rounds(row.exerciseId, [12, 12, 12, 12]))];
    expect(needsProgression(row, 4, half)).toBe(false);
  });

  it("maks mashqlar uchun eslatma yo'q", () => {
    const p = { exerciseId: "fx-pushup", toFailure: true };
    const h = [session("2026-10-12", rounds(p.exerciseId, [30, 30, 30, 30])), session("2026-10-19", rounds(p.exerciseId, [30, 30, 30, 30]))];
    expect(needsProgression(p, 4, h)).toBe(false);
  });

  it("vaqtli mashq: secondsMax", () => {
    const p = { exerciseId: "fx-plank", secondsMin: 40, secondsMax: 60 };
    const mk = (d: string, v: number) => session(d, [1, 2, 3].map((r) => ({ exerciseId: "fx-plank", round: r, seconds: v })));
    expect(needsProgression(p, 3, [mk("2026-10-10", 60), mk("2026-10-17", 60)])).toBe(true);
    expect(needsProgression(p, 3, [mk("2026-10-10", 60), mk("2026-10-17", 50)])).toBe(false);
  });

  it("progressionList dasturdan topadi", () => {
    const h = [session("2026-10-12", rounds(press.exerciseId, [15, 15, 15, 15])), session("2026-10-19", rounds(press.exerciseId, [15, 15, 15, 15]))];
    expect(progressionList(FX_PROGRAM, h, fxLookup)).toEqual([{ weekday: 1, blockId: "d1-t1", exerciseId: press.exerciseId }]);
  });
});

describe("stats", () => {
  const h = [
    session("2026-10-12", rounds(press.exerciseId, [12, 13, 12, 11])),
    session("2026-10-19", rounds(press.exerciseId, [14, 13, 13, 12])),
  ];

  it("lastResult: aniq aylanish, aks holda maksimum", () => {
    expect(lastResult(press.exerciseId, h, 1)).toBe(14);
    expect(lastResult(press.exerciseId, h, 4)).toBe(12);
    expect(lastResult(press.exerciseId, h, 9)).toBe(14);
    expect(lastResult("yoq", h)).toBeUndefined();
  });

  it("standart qiymatlar", () => {
    expect(defaultReps(press)).toBe(14); // (12+15)/2 = 13.5 → 14
    expect(defaultReps(press, 11)).toBe(11);
    expect(defaultReps({ exerciseId: "x", toFailure: true })).toBe(10);
    expect(defaultSeconds({ exerciseId: "x", secondsMin: 40, secondsMax: 60 })).toBe(40);
    expect(defaultSeconds({ exerciseId: "x", secondsMin: 40, secondsMax: 60 }, 75)).toBe(60);
  });

  it("yangi rekord", () => {
    const s = session("2026-10-26", rounds(press.exerciseId, [15, 13, 12, 12]));
    expect(newRecords(s, [...h, s])).toEqual({ [press.exerciseId]: 15 });
    const s2 = session("2026-10-26", rounds(press.exerciseId, [14, 13]));
    expect(newRecords(s2, [...h, s2])).toEqual({});
    // birinchi marta bajarilgan mashq rekord emas
    const first = session("2026-10-26", rounds("fx-plank", [40]));
    expect(newRecords(first, [first])).toEqual({});
  });

  it("mashq seriyasi va haftalik hajm", () => {
    expect(exerciseSeries(press.exerciseId, h)).toEqual([
      { date: "2026-10-12", total: 48, max: 13 },
      { date: "2026-10-19", total: 52, max: 14 },
    ]);
    const v = weeklyVolume(h, "2026-10-25", 3);
    expect(v).toEqual([
      { week: "2026-10-05", sets: 0 },
      { week: "2026-10-12", sets: 4 },
      { week: "2026-10-19", sets: 4 },
    ]);
  });

  it("vazn tendensiyasi", () => {
    const logs = [
      { date: "2026-10-01", kg: 60 },
      { date: "2026-10-08", kg: 60.3 },
      { date: "2026-10-15", kg: 60.6 },
      { date: "2026-10-22", kg: 60.9 },
    ];
    expect(weightTrendPerWeek(logs, "2026-10-25")).toBeCloseTo(0.3, 5);
    expect(formatTrend(0.3)).toBe("+0,3 kg/hafta");
    expect(formatTrend(-0.25)).toBe("−0,3 kg/hafta");
    expect(weightTrendPerWeek([{ date: "2026-10-22", kg: 60 }], "2026-10-25")).toBeUndefined();
  });

  it("3 hafta vazn oshmasa ogohlantirish", () => {
    const flat = [
      { date: "2026-10-01", kg: 60 },
      { date: "2026-10-08", kg: 60 },
      { date: "2026-10-15", kg: 59.9 },
      { date: "2026-10-22", kg: 60 },
    ];
    expect(weightStalled(flat, "2026-10-25")).toBe(true);
    const growing = flat.map((l, i) => ({ ...l, kg: 60 + i * 0.3 }));
    expect(weightStalled(growing, "2026-10-25")).toBe(false);
    expect(weightStalled(flat.slice(2), "2026-10-25")).toBe(false); // ma'lumot yetarli emas
  });
});
