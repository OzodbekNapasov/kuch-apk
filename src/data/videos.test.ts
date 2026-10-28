import { describe, expect, it } from "vitest";
import { parseYouTubeUrl } from "@/lib/youtube";
import { EXERCISE_MAP } from "./library";
import { DEFAULT_PROGRAM } from "./program";
import { EXERCISE_VIDEOS } from "./videos";

describe("mashq videolari", () => {
  it("dasturdagi har bir mashqning demo videosi bor", () => {
    const ids = Object.values(DEFAULT_PROGRAM).flatMap((day) => day.blocks.flatMap((b) => b.items.map((p) => p.exerciseId)));
    const missing = [...new Set(ids)].filter((id) => !EXERCISE_MAP[id]?.video);
    expect(missing).toEqual([]);
  });

  it("faqat mavjud mashqlar uchun va to'g'ri formatdagi ID'lar", () => {
    for (const [id, ref] of Object.entries(EXERCISE_VIDEOS)) {
      expect(EXERCISE_MAP[id], id).toBeDefined();
      expect(parseYouTubeUrl(`https://youtu.be/${ref.id}`)?.id, id).toBe(ref.id);
    }
  });
});
