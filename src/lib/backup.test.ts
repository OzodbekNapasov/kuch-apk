import { describe, expect, it } from "vitest";
import { DEFAULT_PROGRAM } from "@/data/program";
import { DEFAULT_SETTINGS } from "@/data/types";
import { makeBackup, parseBackup } from "./backup";

const data = {
  settings: { ...DEFAULT_SETTINGS, restRoundSec: 75, sound: false },
  history: {
    sessions: [
      {
        id: "a",
        date: "2026-10-26",
        weekday: 1 as const,
        startedAt: 1,
        endedAt: 2,
        completed: true,
        rpe: 8,
        note: "yaxshi",
        sets: [{ exerciseId: "dumbbell-floor-press", date: "2026-10-26", round: 1, reps: 14 }],
      },
    ],
    bodyWeight: [{ date: "2026-10-26", kg: 60.4 }],
    videoLinks: { "goblet-squat": "https://youtu.be/dQw4w9WgXcQ?t=30" },
    ratings: { pushup: "like" as const, plank: "dislike" as const },
  },
  program: {
    program: { ...DEFAULT_PROGRAM, 1: { ...DEFAULT_PROGRAM[1], title: "O'zgartirilgan" } },
    customExercises: {},
  },
};

describe("eksport / import", () => {
  it("round-trip: ma'lumot to'liq qaytadi", () => {
    const json = JSON.stringify(makeBackup(data, new Date("2026-10-26T10:00:00Z")));
    const back = parseBackup(json);
    expect(back.settings).toEqual(data.settings);
    expect(back.history).toEqual(data.history);
    expect(back.program).toEqual(data.program);
  });

  it("noto'g'ri fayllarni rad etadi", () => {
    expect(() => parseBackup("salom")).toThrow(/JSON/);
    expect(() => parseBackup(JSON.stringify({ app: "boshqa" }))).toThrow(/Kuch/);
    expect(() => parseBackup(JSON.stringify({ app: "kuch", version: 99 }))).toThrow(/versiya/);
    expect(() => parseBackup(JSON.stringify({ app: "kuch", version: 1, history: {} }))).toThrow(/Tarix/);
  });

  it("eski (o'chirilgan) sozlamalar tashlanadi, qizish bloklari saqlanadi", () => {
    const b = makeBackup(data);
    const old = JSON.parse(JSON.stringify(b));
    old.program.program[1].blocks.unshift({ id: "x-warmup", kind: "warmup", title: "Qizish", rounds: 1, items: [] });
    old.settings.warmupTransitionSec = 5;
    const back = parseBackup(JSON.stringify(old));
    expect(back.program.program[1].blocks.map((x) => x.id)).toEqual(["x-warmup", ...data.program.program[1].blocks.map((x) => x.id)]);
    expect("warmupTransitionSec" in back.settings).toBe(false);
  });

  it("yangi sozlama maydonlari standart qiymat oladi", () => {
    const b = makeBackup(data);
    const partial = { ...b, settings: { restRoundSec: 60 } };
    expect(parseBackup(JSON.stringify(partial)).settings).toEqual({ ...DEFAULT_SETTINGS, restRoundSec: 60 });
  });
});
