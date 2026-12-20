import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type SessionLog } from "@/data/types";
import { buildSession } from "./buildSession";
import { FX_PROGRAM, fxLookup } from "./testFixtures";
import {
  createPlayer,
  nextWorkIndex,
  playerReducer,
  sessionElapsed,
  stepRemaining,
  toSessionLog,
  trisetExercises,
  trisetGroup,
  type PlayerAction,
  type PlayerState,
} from "./player";

const T0 = 1_000_000;
const make = (history: SessionLog[] = []) =>
  createPlayer({
    id: "x",
    weekday: 1,
    date: "2026-10-26",
    title: "Du",
    steps: buildSession(FX_PROGRAM[1], DEFAULT_SETTINGS, fxLookup),
    history,
    lookup: fxLookup,
    now: T0,
  });

const run = (s: PlayerState, ...actions: PlayerAction[]) => actions.reduce(playerReducer, s);
const indexOf = (s: PlayerState, pred: (st: PlayerState["steps"][number]) => boolean) => s.steps.findIndex(pred);

describe("player", () => {
  it("start → prepare 3 s, tick bilan avtomatik o'tadi", () => {
    let s = run(make(), { type: "start", now: T0 });
    expect(s.status).toBe("running");
    expect(stepRemaining(s, T0 + 1000)).toBeCloseTo(2);
    s = run(s, { type: "tick", now: T0 + 2999 });
    expect(s.currentStepIndex).toBe(0);
    s = run(s, { type: "tick", now: T0 + 3000 });
    expect(s.currentStepIndex).toBe(1);
    expect(s.stepStartedAt).toBe(T0 + 3000);
  });

  it("cho'zilishdagi vaqtli ish avtomatik yoziladi", () => {
    let s = make();
    const i = indexOf(s, (st) => st.kind === "work" && st.p.exerciseId === "fx-stretch-side" && st.side === "chap");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: i, stepStartedAt: T0 };
    expect(s.targets[i]).toBe(30);
    s = run(s, { type: "tick", now: T0 + 30_000 });
    expect(s.logs[i]).toMatchObject({ exerciseId: "fx-stretch-side", side: "chap", seconds: 30 });
    expect(s.steps[s.currentStepIndex].kind).toBe("prepare"); // ikkinchi tomonga 3-2-1
  });

  it("qaytarishli ish foydalanuvchini kutadi va qiymatni yozadi", () => {
    let s = make();
    const i = indexOf(s, (st) => st.kind === "work" && st.p.exerciseId === "fx-press");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: i, stepStartedAt: T0 };
    s = run(s, { type: "tick", now: T0 + 10 * 60_000 });
    expect(s.currentStepIndex).toBe(i);
    s = run(s, { type: "next", now: T0 + 60_000, value: 14 });
    expect(s.logs[i]).toMatchObject({ exerciseId: "fx-press", round: 1, reps: 14 });
    expect(s.currentStepIndex).toBe(i + 1);
  });

  it("ekran 2 daqiqa bloklansa ham dam taymeri to'g'ri (Date.now asosida)", () => {
    let s = make();
    const r = indexOf(s, (st) => st.kind === "rest" && st.reason === "round");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: r, stepStartedAt: T0 };
    // 30 s o'tdi — 60 s qoldi
    expect(stepRemaining(s, T0 + 30_000)).toBeCloseTo(60);
    // telefon 2 daqiqa bloklandi: 90 s dam tugagan, keyingi (qaytarishli) mashqqa o'tilgan
    s = run(s, { type: "tick", now: T0 + 120_000 });
    expect(s.currentStepIndex).toBe(r + 1);
    expect(s.steps[s.currentStepIndex].kind).toBe("work");
    expect(s.stepStartedAt).toBe(T0 + 90_000);
  });

  it("bloklanganda bir nechta taymerli qadam zanjir bo'ylab o'tadi", () => {
    let s = make();
    const r = indexOf(s, (st) => st.kind === "rest" && st.reason === "block" && st.blockId === "d1-s1");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: r, stepStartedAt: T0 };
    // blok dami 60 (blokning o'z dami) + chap 30 + prepare 3 + o'ng 30 = 123 s
    s = run(s, { type: "tick", now: T0 + 123_000 });
    expect(s.steps[s.currentStepIndex].kind).toBe("transition"); // keyingi cho'zilishga o'tish
    expect(Object.keys(s.logs)).toHaveLength(2);
    expect(s.stepStartedAt).toBe(T0 + 123_000);
  });

  it("+15 / −15 dam vaqtini o'zgartiradi", () => {
    let s = make();
    const r = indexOf(s, (st) => st.kind === "rest");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: r, stepStartedAt: T0 };
    s = run(s, { type: "adjust", delta: 15, now: T0 });
    expect(stepRemaining(s, T0)).toBe(105);
    s = run(s, { type: "adjust", delta: -15, now: T0 }, { type: "adjust", delta: -15, now: T0 });
    expect(stepRemaining(s, T0)).toBe(75);
  });

  it("pauza vaqtni to'xtatadi, umumiy vaqtga kirmaydi", () => {
    let s = run(make(), { type: "start", now: T0 }, { type: "pause", now: T0 + 1000 });
    expect(stepRemaining(s, T0 + 50_000)).toBeCloseTo(2);
    s = run(s, { type: "resume", now: T0 + 61_000 });
    expect(stepRemaining(s, T0 + 61_500)).toBeCloseTo(1.5);
    expect(sessionElapsed(s, T0 + 62_000)).toBeCloseTo(2);
  });

  it("nextWorkIndex: dam/o'tishdan keyingi ish qadami", () => {
    const s = make();
    const r = indexOf(s, (st) => st.kind === "rest" && st.reason === "round");
    const next = nextWorkIndex(s, r)!;
    expect(s.steps[next]).toMatchObject({ kind: "work", round: 2 });
    expect(nextWorkIndex(s, s.steps.length - 1)).toBeUndefined();
  });

  describe("triset bir oynada", () => {
    const withBlocks = () => ({ ...make(), blocks: FX_PROGRAM[1].blocks });
    const firstOf = (s: PlayerState, id: string, round = 1) =>
      indexOf(s, (st) => st.kind === "work" && st.p.exerciseId === id && st.round === round);

    it("trisetGroup: aylanadagi barcha ish qadamlari (perSide — ikkala tomon)", () => {
      const s = withBlocks();
      const g = trisetGroup(s, firstOf(s, "fx-press"))!;
      expect(g.map((i) => s.steps[i].kind === "work" && s.steps[i].p.exerciseId)).toEqual(["fx-press", "fx-row", "fx-row", "fx-pushup"]);
      expect(trisetGroup(make(), firstOf(s, "fx-press"))).toBeUndefined(); // bloklar noma'lum
      expect(trisetGroup(s, firstOf(s, "fx-wrist"))).toBeUndefined(); // oddiy set
    });

    it("trisetExercises: aylanadagi mashqlar tartibida, chap/o'ng bitta mashq", () => {
      const s = withBlocks();
      expect(trisetExercises(s, firstOf(s, "fx-press", 2))?.map((p) => p.exerciseId)).toEqual(["fx-press", "fx-row", "fx-pushup"]);
      expect(trisetExercises(s, firstOf(s, "fx-wrist"))).toBeUndefined(); // oddiy set
    });

    it("batch_next: faqat joriy aylana yoziladi va aylanadan keyingi damga o'tiladi", () => {
      let s = withBlocks();
      const i1 = firstOf(s, "fx-press");
      const i2 = firstOf(s, "fx-pushup");
      const other = firstOf(s, "fx-press", 2);
      s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: i1, stepStartedAt: T0 };
      s = run(s, { type: "batch_next", now: T0 + 10_000, logs: { [i1]: 15, [i2]: 20, [other]: 99 } });
      expect(s.logs[i1].reps).toBe(15);
      expect(s.logs[i2].reps).toBe(20);
      expect(s.logs[other]).toBeUndefined();
      expect(s.currentStepIndex).toBe(i2 + 1);
      expect(s.steps[s.currentStepIndex]).toMatchObject({ kind: "rest", reason: "round" });
    });

    it("prev: aylanadan oldingi qadamga qaytadi (o'rtadagi o'tishga emas)", () => {
      let s = withBlocks();
      const i1 = firstOf(s, "fx-press", 2);
      s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: i1 + 2, stepStartedAt: T0 };
      s = run(s, { type: "prev", now: T0 });
      expect(s.currentStepIndex).toBe(i1 - 1);
      expect(s.steps[s.currentStepIndex].kind).toBe("rest");
    });

    it("prev: trisetdan keyingi damdan orqaga qaytganda trisetning 1-qadamiga tushadi", () => {
      let s = withBlocks();
      const first = firstOf(s, "fx-press", 1);
      const last = firstOf(s, "fx-pushup", 1);
      const restAfter = last + 1;
      expect(s.steps[restAfter].kind).toBe("rest");
      s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: restAfter, stepStartedAt: T0 };
      s = run(s, { type: "prev", now: T0 });
      expect(s.currentStepIndex).toBe(first);
    });

    it("pauzada next yoki batch_next bosilsa pauza yechiladi va keyingi dam sanay boshlaydi", () => {
      let s = withBlocks();
      const first = firstOf(s, "fx-press", 1);
      s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: first, stepStartedAt: T0 };
      s = run(s, { type: "pause", now: T0 + 10_000 });
      expect(s.status).toBe("paused");
      s = run(s, { type: "batch_next", now: T0 + 25_000, logs: { [first]: 12 } });
      expect(s.status).toBe("running");
      expect(s.pausedAt).toBeUndefined();
      expect(s.pausedTotal).toBe(15_000);
      expect(s.steps[s.currentStepIndex].kind).toBe("rest");
    });

    it("tick: triset ichidagi vaqtli mashq avtomatik o'tkazib yuborilmaydi", () => {
      let s = withBlocks();
      const plank = firstOf(s, "fx-plank");
      s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: plank, stepStartedAt: T0 };
      s = run(s, { type: "tick", now: T0 + 10 * 60_000 });
      expect(s.currentStepIndex).toBe(plank);
      s = run(s, { type: "batch_next", now: T0, logs: { [plank]: 45 } });
      expect(s.logs[plank]).toMatchObject({ exerciseId: "fx-plank", seconds: 45 });
    });
  });

  it("oldingi qadamga qaytish va qayta kiritish", () => {
    let s = make();
    const i = indexOf(s, (st) => st.kind === "work" && st.p.exerciseId === "fx-press");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: i, stepStartedAt: T0 };
    s = run(s, { type: "next", now: T0, value: 12 }, { type: "prev", now: T0 }, { type: "next", now: T0, value: 15 });
    expect(s.logs[i].reps).toBe(15);
  });

  it("qayta ochilganda: qisqa tanaffusda taymer davom etadi, uzoqda qadam qayta boshlanadi", () => {
    let s = make();
    const r = indexOf(s, (st) => st.kind === "rest");
    s = { ...run(s, { type: "start", now: T0 }), currentStepIndex: r, stepStartedAt: T0, savedAt: T0 };
    const short = run(s, { type: "restore", now: T0 + 20_000 });
    expect(stepRemaining(short, T0 + 20_000)).toBeCloseTo(70);
    const long = run(s, { type: "restore", now: T0 + 3_600_000 });
    expect(long.currentStepIndex).toBe(r);
    expect(stepRemaining(long, T0 + 3_600_000)).toBeCloseTo(90);
  });

  it("oxiriga yetganda finished va to'liq SessionLog", () => {
    let s = run(make(), { type: "start", now: T0 });
    let t = T0;
    for (let g = 0; g < 1000 && s.status !== "finished"; g++) {
      t += 1000;
      s = run(s, { type: "next", now: t, value: 10 });
    }
    expect(s.status).toBe("finished");
    const log = toSessionLog(s, { rpe: 8, note: "zo'r" });
    expect(log.completed).toBe(true);
    expect(log.rpe).toBe(8);
    const works = s.steps.filter((x) => x.kind === "work").length;
    expect(log.sets).toHaveLength(works);
  });

  it("vaqtli mashq maqsadi o'tgan safargi natijadan olinadi", () => {
    const sat = buildSession(FX_PROGRAM[6], DEFAULT_SETTINGS, fxLookup);
    const hist: SessionLog[] = [
      {
        id: "h",
        date: "2026-10-24",
        weekday: 6,
        startedAt: 1,
        endedAt: 2,
        completed: true,
        sets: [{ exerciseId: "fx-plank", date: "2026-10-24", round: 1, seconds: 55 }],
      },
    ];
    const p = createPlayer({ id: "y", weekday: 6, date: "2026-10-31", title: "Sh", steps: sat, history: hist, lookup: fxLookup, now: T0 });
    const i = sat.findIndex((s) => s.kind === "work" && s.p.exerciseId === "fx-plank" && s.round === 1);
    expect(p.targets[i]).toBe(55);
  });
});
