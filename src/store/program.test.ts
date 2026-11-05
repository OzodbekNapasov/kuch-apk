import { describe, expect, it } from "vitest";
import { DEFAULT_PROGRAM } from "@/data/program";
import type { Program } from "@/data/types";
import {
  TRISET_REST_SEC,
  commonRounds,
  useProgram,
  withAllRounds,
  withDefaultDayIfEmpty,
  withDefaultsForBlankDays,
  withMinRounds,
  withoutWarmupCooldown,
  withRepsTarget,
  withRestTimes,
  withTrisetRest,
} from "./program";

describe("dastur migratsiyasi v7", () => {
  it("triset bloklarida dam 2 daqiqa, boshqa tahrirlar saqlanadi", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    const tri = old[3].blocks.find((b) => b.kind === "triset")!;
    tri.restSeconds = 75;
    tri.rounds = 5; // foydalanuvchi tahriri
    tri.note = "eski eslatma";
    const straight = old[3].blocks.find((b) => b.kind === "straight")!;
    straight.restSeconds = 45;

    const next = withTrisetRest(old);
    const t = next[3].blocks.find((b) => b.id === tri.id)!;
    expect(t.restSeconds).toBe(TRISET_REST_SEC);
    expect(t.rounds).toBe(5);
    expect(t.note).toBe(DEFAULT_PROGRAM[3].blocks.find((b) => b.id === tri.id)!.note);
    expect(next[3].blocks.find((b) => b.id === straight.id)!.restSeconds).toBe(45);
    expect(old[3].blocks.find((b) => b.id === tri.id)!.restSeconds).toBe(75); // asl obyekt o'zgarmaydi
  });
});

describe("dastur migratsiyasi v8 — Payshanba", () => {
  it("bo'sh Payshanbaga standart Pull Day qo'yiladi", () => {
    const old: Program = { ...JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), 4: { weekday: 4, title: "", blocks: [] } };
    const next = withDefaultDayIfEmpty(old, 4);
    expect(next[4]).toEqual(DEFAULT_PROGRAM[4]);
    expect(next[4]).not.toBe(DEFAULT_PROGRAM[4]); // nusxa, standart obyekt emas
    expect(next[1]).toBe(old[1]);
  });

  it("foydalanuvchi o'zi kiritgan Payshanbaga tegilmaydi", () => {
    const custom: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    custom[4] = { weekday: 4, title: "Mening kunim", blocks: [{ id: "x", kind: "straight", title: "X", rounds: 2, items: [{ exerciseId: "pushup", repsMin: 10, repsMax: 10 }] }] };
    expect(withDefaultDayIfEmpty(custom, 4)).toBe(custom);
  });
});

describe("dastur migratsiyasi v9 — qizish va sovushsiz", () => {
  it("barcha kunlardan qizish/sovush olib tashlanadi, boshqa bloklar va tahrirlar saqlanadi", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    old[1].blocks.unshift({ id: "mon-warmup", kind: "warmup", title: "Qizish", rounds: 1, items: [{ exerciseId: "march-or-light-jumps", secondsMin: 120, secondsMax: 120 }] });
    old[4].blocks.push({ id: "thu-cooldown", kind: "cooldown", title: "Sovush", rounds: 1, items: [{ exerciseId: "standing-biceps-stretch", secondsMin: 45, secondsMax: 45 }] });
    old[1].blocks[1].rounds = 6; // foydalanuvchi tahriri
    const next = withoutWarmupCooldown(old);
    for (const wd of [1, 3, 4, 6] as const) {
      expect(next[wd].blocks.some((b) => b.kind === "warmup" || b.kind === "cooldown")).toBe(false);
    }
    expect(next[1].blocks[0].rounds).toBe(6);
    expect(next[1].blocks).toHaveLength(DEFAULT_PROGRAM[1].blocks.length);
  });
});

describe("dastur migratsiyasi v10 — 25 takror", () => {
  it("takrorli mashqlar 25 ga, vaqtli va maksimum o'zgarmaydi", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    const items = old[3].blocks.flatMap((b) => b.items);
    items[0].repsMin = 12;
    items[0].repsMax = 20;
    old[1].blocks[0].items[1] = { exerciseId: "pushup", toFailure: true };
    const next = withRepsTarget(old, 25);
    const all = Object.values(next).flatMap((d) => d.blocks.flatMap((b) => b.items));
    for (const p of all) {
      if (p.toFailure) expect(p.repsMin).toBeUndefined();
      else if (p.secondsMin != null) expect(p.repsMin).toBeUndefined();
      else expect([p.repsMin, p.repsMax]).toEqual([25, 25]);
    }
    expect(next[1].blocks[0].items[1]).toEqual({ exerciseId: "pushup", toFailure: true });
    const plank = all.find((p) => p.exerciseId === "plank")!;
    expect(plank.secondsMin).toBe(35);
  });
});

describe("dastur migratsiyasi v11 — kamida 4 set", () => {
  it("2–3 setli bloklar 4 ga, 4 dan ko'plari o'zgarmaydi", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    old[3].blocks[1].rounds = 3;
    old[4].blocks[2].rounds = 2;
    old[1].blocks[0].rounds = 6; // foydalanuvchi ko'paytirgan
    const next = withMinRounds(old, 4);
    expect(next[3].blocks[1].rounds).toBe(4);
    expect(next[4].blocks[2].rounds).toBe(4);
    expect(next[1].blocks[0].rounds).toBe(6);
    for (const d of Object.values(next)) for (const b of d.blocks) expect(b.rounds).toBeGreaterThanOrEqual(4);
  });
});

describe("dastur migratsiyasi v12 — dam vaqtlari", () => {
  it("triset — 120 s, oddiy — 90 s", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    for (const d of Object.values(old)) for (const b of d.blocks) b.restSeconds = 45;
    const next = withRestTimes(old);
    for (const d of Object.values(next))
      for (const b of d.blocks) expect(b.restSeconds, b.id).toBe(b.kind === "triset" ? 120 : 90);
  });
});

describe("dastur migratsiyasi v13 — Shanba", () => {
  it("bo'sh Shanbaga standart dastur qo'yiladi, boshqa kunlarga tegilmaydi", () => {
    const old: Program = { ...JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), 6: { weekday: 6, title: "", blocks: [] } };
    old[1].blocks[0].rounds = 6; // foydalanuvchi tahriri
    const next = withDefaultDayIfEmpty(old, 6);
    expect(next[6]).toEqual(DEFAULT_PROGRAM[6]);
    expect(next[1].blocks[0].rounds).toBe(6);
  });
});

describe("setlar soni 1–7 (Sozlamalar)", () => {
  it("barcha kunlardagi har blok bir xil songa o'tadi, boshqa tahrirlar saqlanadi", () => {
    const old: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    old[1].blocks[0].restSeconds = 45;
    const next = withAllRounds(old, 2);
    for (const d of Object.values(next)) for (const b of d.blocks) expect(b.rounds, b.id).toBe(2);
    expect(next[1].blocks[0].restSeconds).toBe(45);
    expect(commonRounds(next)).toBe(2);
    expect(old[1].blocks[0].rounds).toBe(4); // asl obyekt o'zgarmaydi
  });

  it("1 dan kam va 7 dan ko'p bo'lmaydi; turlicha bo'lsa commonRounds — undefined", () => {
    expect(commonRounds(withAllRounds(DEFAULT_PROGRAM, 0))).toBe(1);
    expect(commonRounds(withAllRounds(DEFAULT_PROGRAM, 12))).toBe(7);
    const mixed = withAllRounds(DEFAULT_PROGRAM, 3);
    mixed[6] = { ...mixed[6], blocks: mixed[6].blocks.map((b, i) => (i === 0 ? { ...b, rounds: 5 } : b)) };
    expect(commonRounds(mixed)).toBeUndefined();
  });

  it("Dastur sahifasidagi blok tugmasi ham 1–7", () => {
    useProgram.getState().replaceAll({ program: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), customExercises: {} });
    const id = DEFAULT_PROGRAM[1].blocks[0].id;
    useProgram.getState().setRounds(1, id, 1);
    expect(useProgram.getState().program[1].blocks[0].rounds).toBe(1);
    useProgram.getState().setRounds(1, id, 9);
    expect(useProgram.getState().program[1].blocks[0].rounds).toBe(7);
  });
});

describe("bulut va zaxira nusxadan kelgan dastur", () => {
  const withBlankSaturday = (): Program => ({ ...JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), 6: { weekday: 6, title: "", blocks: [] } });

  it("Shanba qo'shilishidan oldingi hujjat uni bo'shatib qo'ymaydi", () => {
    const old = withBlankSaturday();
    old[1].blocks[0].rounds = 6; // boshqa qurilmadagi tahrir saqlanadi
    useProgram.getState().replaceAll({ program: old, customExercises: {} });
    expect(useProgram.getState().program[6]).toEqual(DEFAULT_PROGRAM[6]);
    expect(useProgram.getState().program[1].blocks[0].rounds).toBe(6);
  });

  it("mashqlari o'chirilgan kun to'ldirilmaydi — foydalanuvchi o'zi bo'shatgan", () => {
    const cleared: Program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM));
    for (const b of cleared[6].blocks) b.items = [];
    expect(withDefaultsForBlankDays(cleared)[6]).toEqual(cleared[6]);
  });
});
