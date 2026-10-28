import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/data/types";
import { buildSession } from "./buildSession";
import { createPlayer, playerReducer } from "./player";
import { endSignal } from "./signals";
import { FX_PROGRAM, fxLookup } from "./testFixtures";

const T0 = 1_000_000;
const make = () =>
  playerReducer(
    createPlayer({
      id: "x",
      weekday: 1,
      date: "2026-10-26",
      title: "Du",
      steps: buildSession(FX_PROGRAM[1], DEFAULT_SETTINGS, fxLookup),
      blocks: FX_PROGRAM[1].blocks,
      history: [],
      lookup: fxLookup,
      now: T0,
    }),
    { type: "start", now: T0 },
  );

describe("taymer tugash signali", () => {
  it("tayyorlanish tugab mashq boshlansa — go", () => {
    const s = playerReducer(make(), { type: "tick", now: T0 + 3000 });
    expect(s.steps[s.currentStepIndex].kind).toBe("work");
    expect(endSignal(s)).toBe("go");
  });

  it("vaqtli mashq tugab ikkinchi tomonga tayyorlanish / o'tish boshlansa — rest", () => {
    let s = make();
    const i = s.steps.findIndex((st) => st.kind === "work" && st.p.exerciseId === "fx-stretch-side" && st.side === "chap");
    s = { ...s, currentStepIndex: i, stepStartedAt: T0 };
    s = playerReducer(s, { type: "tick", now: T0 + 30_000 });
    expect(s.steps[s.currentStepIndex].kind).toBe("prepare");
    expect(endSignal(s)).toBe("rest");
  });

  it("oxirgi qadam tugasa — done", () => {
    let s = make();
    const last = s.steps.length - 2; // done'dan oldingi vaqtli cho'zilish
    s = { ...s, currentStepIndex: last, stepStartedAt: T0 };
    s = playerReducer(s, { type: "tick", now: T0 + 60 * 60_000 });
    expect(s.status).toBe("finished");
    expect(endSignal(s)).toBe("done");
  });
});
