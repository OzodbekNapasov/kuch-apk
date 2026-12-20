import { describe, expect, it } from "vitest";
import { activeMuscleNames, dayMuscleHeat, musclesFromLabels } from "./muscles";
import type { WorkoutDay } from "@/data/types";

describe("musclesFromLabels", () => {
  it("birinchi muskulni asosiy (2), qolganlarini yordamchi (1) qilib belgilaydi", () => {
    const heat = musclesFromLabels(["Ko'krak", "Triceps", "Old yelka"]);
    expect(heat.chest).toBe(2);
    expect(heat.triceps).toBe(1);
    expect(heat.front_delts).toBe(1);
    expect(heat.quads).toBeUndefined();
  });

  it("orqa yelka va rotator manjetni rear_delts ga ajratadi", () => {
    const heat = musclesFromLabels(["Orqa yelka", "Kuraklar", "Rotator manjet"]);
    expect(heat.rear_delts).toBe(2);
    expect(heat.traps).toBe(1);
    expect(heat.front_delts).toBeUndefined();
  });

  it("oyoq va press muskullarini aniq taniydi", () => {
    const heat = musclesFromLabels(["Kvadriceps", "Dumba", "Son orqasi", "Yon qorin mushaklari", "Boldir mushaklari"]);
    expect(heat.quads).toBe(2);
    expect(heat.glutes).toBe(1);
    expect(heat.hamstrings).toBe(1);
    expect(heat.obliques).toBe(1);
    expect(heat.calves).toBe(1);
  });

  it("butun tana deganda asosiy guruhlarni yengil (1) belgilaydi", () => {
    const heat = musclesFromLabels(["Butun tana"]);
    expect(heat.chest).toBe(1);
    expect(heat.quads).toBe(1);
    expect(heat.lats).toBe(1);
  });
});

describe("dayMuscleHeat", () => {
  it("qizish bloklarini chetlab, asosiy blok muskullarini jamlaydi", () => {
    const day: WorkoutDay = {
      weekday: 1,
      title: "Push",
      blocks: [
        { id: "w", kind: "warmup", title: "Qizish", rounds: 1, items: [{ exerciseId: "w1", secondsMin: 60 }] },
        {
          id: "b1",
          kind: "triset",
          title: "Triset",
          rounds: 4,
          items: [
            { exerciseId: "e1", repsMin: 15 },
            { exerciseId: "e2", repsMin: 12 },
          ],
        },
      ],
    };
    const db: Record<string, { muscles: string[] }> = {
      w1: { muscles: ["Boldir mushaklari"] },
      e1: { muscles: ["Ko'krak", "Triceps"] },
      e2: { muscles: ["O'rta yelka", "Triceps"] },
    };
    const heat = dayMuscleHeat(day, (id) => db[id]);
    expect(heat.calves).toBeUndefined();
    expect(heat.chest).toBe(2);
    expect(heat.front_delts).toBe(2);
    // Triceps 2 ta mashqda 4 aylanadan = 4 ball → asosiy (2) ga ko'tariladi
    expect(heat.triceps).toBe(2);

    const names = activeMuscleNames(heat);
    expect(names.primary).toContain("Ko'krak");
    expect(names.primary).toContain("Triceps");
  });
});
