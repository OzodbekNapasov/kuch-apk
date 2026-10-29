import { EXERCISE_MAP } from "@/data/library";
import { isEasyBlock, type Block, type Exercise, type Prescription, type Settings, type Side, type Step, type WorkoutDay } from "@/data/types";

export type ExerciseLookup = (id: string) => Exercise | undefined;
export const defaultLookup: ExerciseLookup = (id) => EXERCISE_MAP[id];

interface Entry {
  p: Prescription;
  index: number;
  round: number;
}

/** Blok ichidagi bajarilish tartibi: triset — aylanma, oddiy setlar — mashqma-mashq. */
function blockOrder(block: Block): Entry[] {
  const out: Entry[] = [];
  if (block.kind === "straight") {
    block.items.forEach((p, index) => {
      for (let round = 1; round <= block.rounds; round++) out.push({ p, index, round });
    });
  } else {
    for (let round = 1; round <= block.rounds; round++) {
      block.items.forEach((p, index) => out.push({ p, index, round }));
    }
  }
  return out;
}

const SIDES: Side[] = ["chap", "o'ng"];

/**
 * Kunni qadamlar ketma-ketligiga aylantiradi (sof funksiya).
 *
 * prepare → (qizish) → har blok × aylanish × mashq (perSide bo'lsa chap/o'ng alohida)
 * → triset ichida transition → aylanishdan keyin rest("round")
 * → oxirgi aylanishdan keyin rest("block", blokning o'z dam vaqti yoki sozlama) → cho'zilish → done.
 */
export function buildSession(
  day: WorkoutDay,
  settings: Settings,
  lookup: ExerciseLookup = defaultLookup,
): Step[] {
  const steps: Step[] = [];
  const blocks = day.blocks.filter((b) => b.rounds > 0 && b.items.length > 0);
  if (blocks.length === 0) return [{ kind: "done" }];

  const pushWork = (block: Block, blockIndex: number, e: Entry) => {
    const ex = lookup(e.p.exerciseId);
    const sides: (Side | undefined)[] = ex?.perSide ? SIDES : [undefined];
    sides.forEach((side) => {
      const last = steps[steps.length - 1];
      // Vaqtli mashqdan oldin 3-2-1 — agar oldinda dam/o'tish bo'lmasa (masalan, ikkinchi tomonga o'tishda).
      if (ex?.measure === "time" && last?.kind === "work") {
        steps.push({ kind: "prepare", seconds: settings.prepareSec, next: e.p, blockId: block.id });
      }
      steps.push({
        kind: "work",
        blockId: block.id,
        blockIndex,
        round: e.round,
        index: e.index,
        ...(side ? { side } : {}),
        p: e.p,
      });
    });
  };

  steps.push({ kind: "prepare", seconds: settings.prepareSec, next: blocks[0].items[0], blockId: blocks[0].id });

  blocks.forEach((block, bi) => {
    const order = blockOrder(block);
    const transitionSec = isEasyBlock(block) ? settings.stretchTransitionSec : settings.transitionSec;
    const restRound = block.restSeconds ?? settings.restRoundSec;

    order.forEach((e, i) => {
      pushWork(block, bi, e);
      const next = order[i + 1];
      if (!next) return;
      // Oddiy setlarda har set orasida dam (mashq almashganda ham); trisetda — faqat aylanishlar orasida.
      if (block.kind === "straight" || next.round !== e.round) {
        steps.push({ kind: "rest", seconds: restRound, reason: "round", blockId: block.id, next: next.p });
      } else {
        steps.push({ kind: "transition", seconds: transitionSec, next: next.p, blockId: block.id });
      }
    });

    const nextBlock = blocks[bi + 1];
    if (!nextBlock) return;
    const nextP = nextBlock.items[0];
    if (block.kind === "warmup") {
      // Qizishdan keyin uzoq dam kerak emas — faqat jihozni olishga vaqt.
      steps.push({ kind: "transition", seconds: settings.transitionSec, next: nextP, blockId: block.id });
    } else {
      // Blok tugagach ham o'sha blokning dam vaqti (triset — 2 daqiqa, oddiy setlar — 1,5 daqiqa); yo'q bo'lsa — sozlama.
      steps.push({ kind: "rest", seconds: block.restSeconds ?? settings.restBlockSec, reason: "block", blockId: block.id, next: nextP });
    }
  });

  steps.push({ kind: "done" });
  return steps;
}
