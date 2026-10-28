import { MAIN_EXERCISES } from "./exercises";
import imageManifest from "./imageManifest.json";
import type { Exercise, ExerciseDef } from "./types";
import { EXERCISE_VIDEOS } from "./videos";

/** `scripts/fetch-exercise-images.mjs` yaratadigan manifest: id → kadrlar yo'li. */
const frames = imageManifest as Record<string, string[]>;

function withAnimation(def: ExerciseDef): Exercise {
  const f = frames[def.id];
  const video = EXERCISE_VIDEOS[def.id];
  return {
    ...def,
    ...(video ? { video } : {}),
    animation: f && f.length >= 1 ? { type: "frames", frames: f } : { type: "svg", component: def.id },
  };
}

export const EXERCISES: Exercise[] = [...MAIN_EXERCISES].map(
  withAnimation,
);

export const EXERCISE_MAP: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

/** Foydalanuvchi qo'shgan mashqlar bilan birga qidirish uchun. */
export function getExercise(id: string, custom: Record<string, Exercise> = {}): Exercise | undefined {
  return custom[id] ?? EXERCISE_MAP[id];
}
