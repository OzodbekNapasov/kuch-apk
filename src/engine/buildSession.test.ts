import { describe, expect, it } from "vitest";
import { DEFAULT_PROGRAM } from "@/data/program";
import { EXERCISE_MAP } from "@/data/library";
import { DEFAULT_SETTINGS, WEEKDAYS, isEmptyDay, type Step, type WorkoutDay } from "@/data/types";
import { buildSession } from "./buildSession";
import { estimateDuration, tempoSeconds, workSeconds } from "./estimateDuration";
import { FX_MAP, FX_PROGRAM, fxLookup } from "./testFixtures";

const S = DEFAULT_SETTINGS;
type Work = Extract<Step, { kind: "work" }>;
const works = (steps: Step[]) => steps.filter((s): s is Work => s.kind === "work");

describe("haqiqiy dastur va kutubxona", () => {
  it("dasturdagi barcha mashq id'lari kutubxonada bor", () => {
    for (const wd of WEEKDAYS) {
      for (const b of DEFAULT_PROGRAM[wd].blocks) {
        for (const p of b.items) expect(EXERCISE_MAP[p.exerciseId], p.exerciseId).toBeDefined();
      }
    }
  });

  it("har mashqda texnika 3–4, xatolar 2–3, nafas bor", () => {
    for (const e of Object.values(EXERCISE_MAP)) {
      expect(e.cues.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.cues.length, e.id).toBeLessThanOrEqual(4);
      expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.mistakes.length, e.id).toBeLessThanOrEqual(3);
      expect(e.breathing.length, e.id).toBeGreaterThan(5);
      expect(e.muscles.length, e.id).toBeGreaterThan(0);
    }
  });

  it("Dushanba (Push) — hujjatdagi tuzilma", () => {
    const mon = DEFAULT_PROGRAM[1];
    const summary = mon.blocks.map((b) => `${b.kind}:${b.rounds}:${b.items.length}:${b.restSeconds ?? "-"}`);
    expect(summary).toEqual(["warmup:1:4:-", "straight:4:3:90", "triset:4:3:120", "triset:4:3:120", "triset:2:3:120"]);
    // qizish 2 + 2 + 3 + 3 daqiqa
    expect(mon.blocks[0].items.map((p) => p.secondsMin)).toEqual([120, 120, 180, 180]);
    // ko'krak asosiy: 4 × 25 / 20 / 25
    expect(mon.blocks[1].items.map((p) => p.repsMin)).toEqual([25, 20, 25]);
  });

  it("Dushanba taxminan 90 daqiqa (reja: 90)", () => {
    const sec = estimateDuration(buildSession(DEFAULT_PROGRAM[1], S), S);
    console.log(`Dushanba: ${(sec / 60).toFixed(1)} daqiqa`);
    expect(sec / 60).toBeGreaterThan(80);
    expect(sec / 60).toBeLessThan(100);
  });

  it("har triset aylanasidan keyin 2 daqiqa dam", () => {
    for (const wd of [1, 3, 4] as const) {
      const steps = buildSession(DEFAULT_PROGRAM[wd], S);
      const trisetIds = new Set(DEFAULT_PROGRAM[wd].blocks.filter((b) => b.kind === "triset").map((b) => b.id));
      const rests = steps.filter((st) => st.kind === "rest" && st.reason === "round" && trisetIds.has(st.blockId));
      expect(rests.length).toBeGreaterThan(0);
      expect(rests.every((st) => st.kind === "rest" && st.seconds === 120)).toBe(true);
    }
  });

  it("Payshanba (Pull Day) — qo'llanmadagi tuzilma", () => {
    const thu = DEFAULT_PROGRAM[4];
    const summary = thu.blocks.map((b) => `${b.kind}:${b.rounds}:${b.items.length}:${b.restSeconds ?? "-"}`);
    expect(summary).toEqual([
      "warmup:1:4:-",
      "straight:4:1:105",
      "straight:3:1:75",
      "straight:2:1:75",
      "triset:3:3:120",
      "straight:3:2:75",
      "triset:2:3:120",
      "cooldown:1:4:-",
    ]);
    // qizish 2 + 2 + 3 + 3 daqiqa
    expect(thu.blocks[0].items.map((p) => p.secondsMin)).toEqual([120, 120, 180, 180]);
    // bir qo'l bilan tortish — har qo'lga alohida qadam
    const oneArm = buildSession(thu, S).filter((st) => st.kind === "work" && st.p.exerciseId === "one-arm-dumbbell-row");
    expect(oneArm.map((st) => st.kind === "work" && st.side)).toEqual(["chap", "o'ng", "chap", "o'ng"]);
  });

  it("Payshanba 90 daqiqaga sig'adi", () => {
    const sec = estimateDuration(buildSession(DEFAULT_PROGRAM[4], S), S);
    console.log(`Payshanba: ${(sec / 60).toFixed(1)} daqiqa`);
    expect(sec / 60).toBeGreaterThan(60);
    expect(sec / 60).toBeLessThanOrEqual(90);
  });

  it("Chorshanba (Oyoq + Qorin) — hujjatdagi tuzilma (sovushsiz)", () => {
    const wed = DEFAULT_PROGRAM[3];
    const summary = wed.blocks.map((b) => `${b.kind}:${b.rounds}:${b.items.length}:${b.restSeconds ?? "-"}`);
    expect(summary).toEqual([
      "warmup:1:4:-",
      "straight:4:1:90",
      "straight:3:1:90",
      "straight:3:1:60",
      "triset:3:3:120",
      "triset:2:3:120",
      "triset:3:3:120",
    ]);
    expect(wed.blocks[0].items.map((p) => p.secondsMin)).toEqual([120, 120, 180, 180]);
    expect(wed.blocks.some((b) => b.kind === "cooldown")).toBe(false);
  });

  it("qizishdan keyin blok dami emas, qisqa o'tish; oddiy setlar orasida 90 s", () => {
    const steps = buildSession(DEFAULT_PROGRAM[1], S);
    const lastWarm = works(steps).filter((w) => w.blockId === "mon-warmup").at(-1)!;
    const after = steps[steps.indexOf(lastWarm) + 1];
    expect(after.kind === "transition" && after.seconds).toBe(S.transitionSec);
    const chestRests = steps.filter((s) => s.kind === "rest" && s.reason === "round" && s.blockId === "mon-chest");
    expect(chestRests).toHaveLength(11); // 12 set → 11 ta dam
    expect(chestRests.every((r) => r.kind === "rest" && r.seconds === 90)).toBe(true);
  });

  it("bo'sh kun → faqat done", () => {
    const empty: WorkoutDay = { weekday: 1, title: "", blocks: [] };
    expect(isEmptyDay(empty)).toBe(true);
    expect(buildSession(empty, S)).toEqual([{ kind: "done" }]);
  });
});

describe("buildSession (test fiksturasi bilan)", () => {
  const day = FX_PROGRAM[1];
  const steps = buildSession(day, S, fxLookup);

  it("prepare bilan boshlanadi, darhol birinchi trisetning birinchi mashqi, done bilan tugaydi", () => {
    expect(steps[0].kind).toBe("prepare");
    const w = steps[1];
    expect(w.kind === "work" && w.p.exerciseId).toBe("fx-press");
    expect(steps.at(-1)?.kind).toBe("done");
    expect(steps.filter((s) => s.kind === "done")).toHaveLength(1);
  });

  it("bloklar tartibi: Triset 1 → Triset 2 → oddiy setlar → cho'zilish", () => {
    const order: string[] = [];
    for (const w of works(steps)) if (order.at(-1) !== w.blockId) order.push(w.blockId);
    expect(order).toEqual(["d1-t1", "d1-t2", "d1-s1", "d1-cooldown"]);
  });

  it("triset: aylanish ichida transition, aylanishlar orasida round dami, oxirida block dami", () => {
    const t1 = steps.filter((s) => s.kind !== "prepare" && "blockId" in s && s.blockId === "d1-t1");
    // 4 aylanish × (1 + 2 tomon + 1) = 16 ish; har aylanishda 2 o'tish; 3 round dami; 1 block dami
    expect(works(t1)).toHaveLength(16);
    expect(t1.filter((s) => s.kind === "transition")).toHaveLength(8);
    expect(t1.filter((s) => s.kind === "rest" && s.reason === "round")).toHaveLength(3);
    expect(t1.filter((s) => s.kind === "rest" && s.reason === "block")).toHaveLength(1);
    expect(t1.slice(0, 6).map((s) => s.kind)).toEqual(["work", "transition", "work", "work", "transition", "work"]);
  });

  it("oxirgi aylanishdan keyin round emas, block dami", () => {
    const i = steps.findIndex((s) => s.kind === "work" && s.blockId === "d1-t1" && s.round === 4 && s.index === 2);
    const after = steps[i + 1];
    expect(after.kind === "rest" && after.reason).toBe("block");
    expect(after.kind === "rest" && after.seconds).toBe(S.restBlockSec);
  });

  it("round dami sozlamadan olinadi va sozlama o'zgarsa o'zgaradi", () => {
    const r = steps.find((s) => s.kind === "rest" && s.reason === "round");
    expect(r?.kind === "rest" && r.seconds).toBe(90);
    const fast = buildSession(day, { ...S, restRoundSec: 30 }, fxLookup);
    const r2 = fast.find((s) => s.kind === "rest" && s.reason === "round");
    expect(r2?.kind === "rest" && r2.seconds).toBe(30);
  });

  it("perSide: chap/o'ng alohida qadam, qaytarishli mashqda orasida qadam yo'q", () => {
    const rows = works(steps).filter((w) => w.p.exerciseId === "fx-row");
    expect(rows).toHaveLength(8);
    expect(rows.slice(0, 2).map((w) => w.side)).toEqual(["chap", "o'ng"]);
    expect(steps[steps.indexOf(rows[0]) + 1]).toBe(rows[1]);
  });

  it("vaqtli perSide cho'zilishda tomonlar orasida prepare", () => {
    const i = steps.findIndex((s) => s.kind === "work" && s.p.exerciseId === "fx-stretch-side" && s.side === "chap");
    expect(steps[i + 1].kind).toBe("prepare");
    const w = steps[i + 2];
    expect(w.kind === "work" && w.side).toBe("o'ng");
    const t = steps[i + 3];
    expect(t.kind === "transition" && t.seconds).toBe(S.stretchTransitionSec);
  });

  it("oddiy setlar: mashqma-mashq, har set orasida 60 s", () => {
    const s1 = steps.filter((s) => "blockId" in s && s.blockId === "d1-s1");
    expect(works(s1).map((w) => `${w.p.exerciseId}#${w.round}`)).toEqual([
      "fx-wrist#1",
      "fx-wrist#2",
      "fx-wrist#3",
      "fx-wrist-rev#1",
      "fx-wrist-rev#2",
      "fx-wrist-rev#3",
    ]);
    const rests = s1.filter((s) => s.kind === "rest" && s.reason === "round");
    expect(rests).toHaveLength(5);
    expect(rests.every((r) => r.kind === "rest" && r.seconds === 60)).toBe(true);
  });
});

describe("estimateDuration", () => {
  it("tempo yig'indisi", () => {
    expect(tempoSeconds("3-1-1")).toBe(5);
    expect(tempoSeconds("abc")).toBeUndefined();
    expect(tempoSeconds(undefined)).toBeUndefined();
  });

  it("ish qadamlari: reps × 3 s, tempo, maks = 40 s, vaqt = o'rtacha", () => {
    expect(workSeconds({ exerciseId: "x", repsMin: 12, repsMax: 15 }, FX_MAP["fx-press"])).toBe(40.5);
    expect(workSeconds({ exerciseId: "x", repsMin: 15, repsMax: 20 }, FX_MAP["fx-goblet"])).toBe(87.5);
    expect(workSeconds({ exerciseId: "x", toFailure: true }, FX_MAP["fx-pushup"])).toBe(40);
    expect(workSeconds({ exerciseId: "x", secondsMin: 40, secondsMax: 60 }, FX_MAP["fx-plank"])).toBe(50);
  });

  it("qadamlar yig'indisi", () => {
    const day: WorkoutDay = {
      weekday: 1,
      title: "t",
      blocks: [
        {
          id: "b",
          kind: "triset",
          title: "Triset 1",
          rounds: 1,
          items: [
            { exerciseId: "fx-press", repsMin: 12, repsMax: 15 },
            { exerciseId: "fx-pushup", toFailure: true },
          ],
        },
      ],
    };
    // prepare 3 + 40,5 + o'tish 10 + 40 = 93,5 → 94
    expect(estimateDuration(buildSession(day, S, fxLookup), S, fxLookup)).toBe(94);
  });
});
