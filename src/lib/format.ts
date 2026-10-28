import type { Block, Exercise, Prescription, Side, Step } from "@/data/types";

export function sideWord(ex?: Exercise): string {
  switch (ex?.sideLabel) {
    case "oyoq":
      return "har oyoqqa";
    case "qo'l":
      return "har qo'lga";
    default:
      return "har tomonga";
  }
}

export function sideName(side: Side, ex?: Exercise): string {
  const cap = side === "chap" ? "Chap" : "O'ng";
  if (ex?.sideLabel === "oyoq") return `${cap} oyoq`;
  if (ex?.sideLabel === "qo'l") return `${cap} qo'l`;
  return `${cap} tomon`;
}

const range = (a?: number, b?: number) => (a != null && b != null && a !== b ? `${a}–${b}` : `${a ?? b ?? ""}`);

/** "12–15", "maks", "40–60 s" (+ "har oyoqqa") */
export function prescriptionLabel(p: Prescription, ex?: Exercise, withSide = true): string {
  let main: string;
  if (p.toFailure) main = "maks";
  else if (ex?.measure === "time" || (p.secondsMin != null && p.repsMin == null)) main = `${range(p.secondsMin, p.secondsMax)} s`;
  else main = range(p.repsMin, p.repsMax);
  return withSide && ex?.perSide ? `${main} (${sideWord(ex)})` : main;
}

/** Blok sarlavhasi: dasturdagi nom, bo'lmasa turiga qarab standart nom. */
export function blockKindLabel(b: Block): string {
  if (b.title) return b.title;
  switch (b.kind) {
    case "warmup":
      return "Qizish";
    case "cooldown":
      return "Cho'zilish";
    case "straight":
      return "Oddiy setlar";
    default:
      return "Triset";
  }
}

/** Mashg'ulot ekrani tepasidagi yozuv: "Triset 2 · Aylanish 3/4 · Mashq 2/3" */
export function stepContext(step: Step, blocks: Block[]): string {
  if (step.kind === "done") return "Yakun";
  const block = blocks.find((b) => b.id === step.blockId);
  if (!block) return "";
  const name = blockKindLabel(block);
  if (step.kind !== "work") {
    if (step.kind === "rest") return step.reason === "block" ? `${name} tugadi · Dam` : `${name} · Dam`;
    return name;
  }
  const n = block.items.length;
  if (block.kind === "warmup" || block.kind === "cooldown") return `${name} · ${step.index + 1}/${n}`;
  // Blokda bitta mashq bo'lsa "Mashq 1/1" ortiqcha — ko'rsatilmaydi.
  const ex = n > 1 ? ` · Mashq ${step.index + 1}/${n}` : "";
  if (block.kind === "straight") return `${name} · Set ${step.round}/${block.rounds}${ex}`;
  return `${name} · Aylanish ${step.round}/${block.rounds}${ex}`;
}

/** Ish qadamining tartibi: "2-set · jami 4 ta", trisetda "3-aylana · jami 3 ta", qizish/cho'zilishda "2-mashq · jami 4 ta" (+ tomon). */
export function setLabel(step: Extract<Step, { kind: "work" }>, block: Block, ex?: Exercise): string {
  const base =
    block.kind === "straight"
      ? `${step.round}-set · jami ${block.rounds} ta`
      : block.kind === "triset"
        ? `${step.round}-aylana · jami ${block.rounds} ta`
        : `${step.index + 1}-mashq · jami ${block.items.length} ta`;
  return step.side ? `${base} · ${sideName(step.side, ex)}` : base;
}

export const formatMinutes = (seconds: number) => `~${Math.round(seconds / 60)} daqiqa`;

export const formatKg = (kg: number) => `${kg.toFixed(1).replace(".", ",")} kg`;

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
