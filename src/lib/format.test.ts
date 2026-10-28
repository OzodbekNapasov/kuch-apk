import { describe, expect, it } from "vitest";
import type { Block, Step } from "@/data/types";
import { FX_MAP } from "@/engine/testFixtures";
import { setLabel, stepContext } from "./format";

type Work = Extract<Step, { kind: "work" }>;
const work = (over: Partial<Work> = {}): Work => ({
  kind: "work",
  blockId: "b",
  blockIndex: 0,
  round: 2,
  index: 1,
  p: { exerciseId: "fx-press", repsMin: 10 },
  ...over,
});
const block = (kind: Block["kind"]): Block => ({
  id: "b",
  kind,
  title: "B",
  rounds: 4,
  items: [{ exerciseId: "a" }, { exerciseId: "b" }, { exerciseId: "c" }],
});

describe("stepContext", () => {
  it("bir nechta mashqli blok: set va mashq raqami", () => {
    expect(stepContext(work(), [block("straight")])).toBe("B · Set 2/4 · Mashq 2/3");
  });

  it("bitta mashqli blokda 'Mashq 1/1' ko'rsatilmaydi", () => {
    const single = { ...block("straight"), items: [{ exerciseId: "a" }] };
    expect(stepContext(work({ index: 0 }), [single])).toBe("B · Set 2/4");
  });
});

describe("setLabel", () => {
  it("oddiy setlar: nechanchi set", () => {
    expect(setLabel(work(), block("straight"))).toBe("2-set · jami 4 ta");
  });

  it("triset: nechanchi aylana", () => {
    expect(setLabel(work({ round: 3 }), block("triset"))).toBe("3-aylana · jami 4 ta");
  });

  it("qizish/cho'zilish: nechanchi mashq", () => {
    expect(setLabel(work({ round: 1, index: 0 }), block("warmup"))).toBe("1-mashq · jami 3 ta");
  });

  it("perSide: tomon qo'shiladi", () => {
    expect(setLabel(work({ side: "o'ng" }), block("straight"), FX_MAP["fx-row"])).toBe("2-set · jami 4 ta · O'ng qo'l");
  });
});
