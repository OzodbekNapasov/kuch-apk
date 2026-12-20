import { isEasyBlock, type Exercise, type WorkoutDay } from "@/data/types";

export type MuscleGroupId =
  | "chest"
  | "front_delts"
  | "rear_delts"
  | "traps"
  | "biceps"
  | "triceps"
  | "forearms"
  | "lats"
  | "lower_back"
  | "abs"
  | "obliques"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves";

/** 2 = asosiy (primary) yuklama, 1 = yordamchi (secondary) yuklama */
export type MuscleHeat = Partial<Record<MuscleGroupId, 1 | 2>>;

export const MUSCLE_LABELS_UZ: Record<MuscleGroupId, string> = {
  chest: "Ko'krak",
  front_delts: "Old va o'rta yelka",
  rear_delts: "Orqa yelka",
  traps: "Trapetsiya va kuraklar",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Bilak",
  lats: "Keng orqa",
  lower_back: "Bel",
  abs: "Press (qorin)",
  obliques: "Yon qorin",
  quads: "Son oldi (kvadriceps)",
  hamstrings: "Son orqasi",
  glutes: "Dumba",
  calves: "Boldir",
};

const ALL_MAIN_GROUPS: MuscleGroupId[] = [
  "chest",
  "front_delts",
  "lats",
  "abs",
  "quads",
  "glutes",
];

function matchLabel(raw: string): MuscleGroupId[] {
  const s = raw.toLowerCase();
  const out = new Set<MuscleGroupId>();

  if (s.includes("butun tana")) {
    ALL_MAIN_GROUPS.forEach((g) => out.add(g));
    return [...out];
  }
  if (s.includes("ko'krak") || s.includes("kokrak")) out.add("chest");
  if (s.includes("orqa yelka") || s.includes("rotator")) {
    out.add("rear_delts");
  } else if (s.includes("yelka")) {
    out.add("front_delts");
  }
  if (s.includes("trapetsiya") || s.includes("kurak") || s.includes("rombsimon")) out.add("traps");
  if (s.includes("biceps") || s.includes("brachialis")) out.add("biceps");
  if (s.includes("triceps")) out.add("triceps");
  if (s.includes("bilak")) out.add("forearms");
  if (s.includes("keng orqa")) out.add("lats");
  if (s.includes("bel")) out.add("lower_back");
  if (s.includes("yon qorin")) {
    out.add("obliques");
  } else if (s.includes("press") || s.includes("qorin") || s.includes("tana markazi") || s.includes("diafragma")) {
    out.add("abs");
  }
  if (s.includes("kvadriceps") || s.includes("son oldi")) out.add("quads");
  if (s.includes("son orqasi")) out.add("hamstrings");
  if (s.includes("dumba")) out.add("glutes");
  if (s.includes("boldir")) out.add("calves");

  return [...out];
}

function setHeat(map: MuscleHeat, group: MuscleGroupId, level: 1 | 2) {
  const prev = map[group] ?? 0;
  if (level > prev) map[group] = level;
}

/** Mashqning muskul ro'yxatidan anatomik xarita issiqligini hisoblaydi (1-muskul asosiy, qolganlari yordamchi). */
export function musclesFromLabels(labels: string[]): MuscleHeat {
  const heat: MuscleHeat = {};
  labels.forEach((label, index) => {
    const groups = matchLabel(label);
    const level: 1 | 2 = index === 0 && !label.toLowerCase().includes("butun tana") ? 2 : 1;
    for (const g of groups) setHeat(heat, g, level);
  });
  return heat;
}

/** Butun mashg'ulot kuni bo'yicha asosiy va yordamchi muskullar xaritasini tuzadi (qizish/cho'zilishsiz). */
export function dayMuscleHeat(
  day: WorkoutDay,
  lookup: (exerciseId: string) => Pick<Exercise, "muscles"> | undefined,
): MuscleHeat {
  const counts: Partial<Record<MuscleGroupId, number>> = {};
  const heat: MuscleHeat = {};

  for (const block of day.blocks) {
    if (isEasyBlock(block) || block.rounds <= 0) continue;
    for (const item of block.items) {
      const ex = lookup(item.exerciseId);
      if (!ex) continue;
      const exHeat = musclesFromLabels(ex.muscles);
      for (const [k, v] of Object.entries(exHeat) as [MuscleGroupId, 1 | 2][]) {
        const weight = v === 2 ? block.rounds : block.rounds * 0.5;
        counts[k] = (counts[k] ?? 0) + weight;
        if (v === 2) setHeat(heat, k, 2);
        else setHeat(heat, k, 1);
      }
    }
  }

  // Agar biror yordamchi muskul bir nechta blokda ko'p ishlasa — u ham asosiy darajaga ko'tariladi
  for (const [k, score] of Object.entries(counts) as [MuscleGroupId, number][]) {
    if (score >= 4) setHeat(heat, k, 2);
  }
  return heat;
}

/** Xaritada faol bo'lgan muskullarni (avval asosiylari) o'zbekcha nom bilan qaytaradi. */
export function activeMuscleNames(heat: MuscleHeat): { primary: string[]; secondary: string[] } {
  const primary: string[] = [];
  const secondary: string[] = [];
  for (const [k, v] of Object.entries(heat) as [MuscleGroupId, 1 | 2][]) {
    if (v === 2) primary.push(MUSCLE_LABELS_UZ[k]);
    else if (v === 1) secondary.push(MUSCLE_LABELS_UZ[k]);
  }
  return { primary, secondary };
}
