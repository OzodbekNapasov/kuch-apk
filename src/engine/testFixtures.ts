/**
 * Faqat testlar uchun: dvigatelni haqiqiy dasturdan mustaqil tekshirish maqsadida soxta mashqlar va dastur.
 * (Haqiqiy dastur `src/data/program.ts` — foydalanuvchi beradi.)
 */
import type { Block, Exercise, ExerciseDef, Prescription, Program, Weekday, WorkoutDay } from "@/data/types";
import type { ExerciseLookup } from "./buildSession";

const ex = (d: Partial<ExerciseDef> & Pick<ExerciseDef, "id">): Exercise => ({
  nameUz: d.id,
  nameEn: d.id,
  category: "main",
  measure: "reps",
  muscles: ["Test"],
  equipment: ["gantel"],
  perSide: false,
  cues: ["a", "b", "c"],
  mistakes: ["x", "y"],
  breathing: "nafas",
  ...d,
  animation: { type: "svg", component: "default" },
});

export const FX_EXERCISES: Exercise[] = [
  ex({ id: "fx-press" }),
  ex({ id: "fx-row", perSide: true, sideLabel: "qo'l" }),
  ex({ id: "fx-pushup", equipment: ["tana_vazni"] }),
  ex({ id: "fx-goblet", tempo: "3-1-1" }),
  ex({ id: "fx-curl" }),
  ex({ id: "fx-plank", measure: "time" }),
  ex({ id: "fx-wrist" }),
  ex({ id: "fx-wrist-rev" }),
  ex({ id: "fx-stretch-side", category: "stretch", measure: "time", perSide: true }),
  ex({ id: "fx-stretch", category: "stretch", measure: "time" }),
];

export const FX_MAP: Record<string, Exercise> = Object.fromEntries(FX_EXERCISES.map((e) => [e.id, e]));
export const fxLookup: ExerciseLookup = (id) => FX_MAP[id];

const r = (exerciseId: string, focus: string, min: number, max = min): Prescription => ({ exerciseId, focus, repsMin: min, repsMax: max });

function fxDay(weekday: Weekday): WorkoutDay {
  const p = `d${weekday}`;
  const blocks: Block[] = [
    {
      id: `${p}-t1`,
      kind: "triset",
      title: "Triset 1",
      rounds: 4,
      items: [r("fx-press", "Ko'krak", 12, 15), r("fx-row", "Orqa", 12), { exerciseId: "fx-pushup", focus: "Triceps", toFailure: true }],
    },
    {
      id: `${p}-t2`,
      kind: "triset",
      title: "Triset 2",
      rounds: 3,
      items: [r("fx-goblet", "Ko'krak", 15, 20), r("fx-curl", "Orqa", 12), { exerciseId: "fx-plank", focus: "Triceps", secondsMin: 40, secondsMax: 60 }],
    },
    {
      id: `${p}-s1`,
      kind: "straight",
      title: "Oddiy setlar",
      rounds: 3,
      restSeconds: 60,
      items: [r("fx-wrist", "Bilak", 15, 20), r("fx-wrist-rev", "Bilak", 15)],
    },
    {
      id: `${p}-cooldown`,
      kind: "cooldown",
      title: "Cho'zilish",
      rounds: 1,
      items: [
        { exerciseId: "fx-stretch-side", secondsMin: 30, secondsMax: 45 },
        { exerciseId: "fx-stretch", secondsMin: 30, secondsMax: 45 },
      ],
    },
  ];
  return { weekday, title: "Test kuni", blocks };
}

export const FX_PROGRAM: Program = { 1: fxDay(1), 3: fxDay(3), 4: fxDay(4), 6: fxDay(6) };
