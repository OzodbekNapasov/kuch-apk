import type { PlayerState } from "./player";

/**
 * Taymer tugaganda chalinadigan signal turi:
 * - "go"   — dam / tayyorlanish / o'tish tugadi, mashq boshlanadi;
 * - "rest" — vaqtli mashq tugadi (keyin dam, o'tish yoki ikkinchi tomonga tayyorlanish);
 * - "done" — mashg'ulot to'liq tugadi.
 */
export type EndSignal = "go" | "rest" | "done";

/** Taymerli qadam tugab, pleer `next` holatiga o'tgandan keyin qaysi signal chalinadi. */
export function endSignal(next: PlayerState): EndSignal {
  if (next.status === "finished") return "done";
  return next.steps[next.currentStepIndex]?.kind === "work" ? "go" : "rest";
}

/** Har signal uchun tebranish naqshi (ms): ovozsiz holatda ham farqlash oson bo'lsin. */
export const VIBRATION: Record<EndSignal, number[]> = {
  go: [120, 60, 120, 60, 260],
  rest: [450],
  done: [200, 100, 200, 100, 600],
};
