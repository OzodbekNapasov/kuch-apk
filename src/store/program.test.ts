import { describe, expect, it } from "vitest";
import { DEFAULT_PROGRAM } from "@/data/program";
import type { Program } from "@/data/types";
import { TRISET_REST_SEC, withTrisetRest } from "./program";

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
