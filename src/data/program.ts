import type { Prescription, Program, WorkoutDay } from "./types";

/*
 * Dastur foydalanuvchi bergan hujjatlardan.
 * Har kun: { weekday, title, blocks: Block[] } (Block — "warmup" | "triset" | "straight" | "cooldown").
 */

const reps = (exerciseId: string, min: number, max: number = min): Prescription => ({ exerciseId, repsMin: min, repsMax: max });
const secs = (exerciseId: string, seconds: number): Prescription => ({ exerciseId, secondsMin: seconds, secondsMax: seconds });

const empty = (weekday: WorkoutDay["weekday"]): WorkoutDay => ({ weekday, title: "", blocks: [] });

// ── DUSHANBA — Push mashg'uloti (Dushanba_Push_Mashgulot_Dasturi.docx) ──
// Maqsad: mushak massasini oshirish · Jihozlar: 2 ta 6 kg gantel va rezina · Reja: ~90 daqiqa
const monday: WorkoutDay = {
  weekday: 1,
  title: "Push — ko'krak + yelka + triceps",
  blocks: [
    {
      id: "mon-warmup",
      kind: "warmup",
      title: "Qizish",
      rounds: 1,
      items: [
        secs("march-or-light-jumps", 120),
        secs("shoulder-rolls-arm-swings", 120),
        secs("easy-pushup", 180),
        secs("band-warmup-pulls", 180),
      ],
    },
    {
      id: "mon-chest",
      kind: "straight",
      title: "Ko'krak — asosiy mashqlar",
      rounds: 4,
      restSeconds: 90,
      items: [reps("dumbbell-floor-press", 25), reps("pushup", 20), reps("dumbbell-floor-fly", 25)],
      note: "Fly mashqida tirsaklar biroz bukilgan bo'lsin. Yelkada noqulaylik sezilsa, mashqni to'xtating.",
    },
    {
      id: "mon-shoulders",
      kind: "triset",
      title: "Yelka triset",
      rounds: 4,
      restSeconds: 120,
      items: [reps("dumbbell-shoulder-press", 15), reps("lateral-raise", 20), reps("band-face-pull", 20)],
      note: "Uch mashqni ketma-ket bajaring; har aylana tugagach 2 daqiqa dam oling. Pressda belni ortiqcha qayirmang, gantellarni siltamang.",
    },
    {
      id: "mon-triceps",
      kind: "triset",
      title: "Triceps triset",
      rounds: 4,
      restSeconds: 120,
      items: [reps("one-arm-overhead-extension", 10), reps("band-triceps-pushdown", 12, 20), reps("close-grip-pushup", 12)],
      note: "Har aylana tugagach 2 daqiqa dam oling. Bilak yoki yelka og'risa, tor otjimaniyani rezina bilan triceps yozishga almashtiring.",
    },
    {
      id: "mon-chest-final",
      kind: "triset",
      title: "Ko'krak — yakuniy triset",
      rounds: 2,
      restSeconds: 120,
      items: [reps("band-chest-press", 20), reps("slow-negative-pushup", 12), reps("dumbbell-floor-press", 15)],
      note: "2 aylana bajaring. Mashqlar orasida qisqa tanaffus, aylana tugagach 2 daqiqa dam. Texnika buzilsa, takrorlarni kamaytiring.",
    },
  ],
};

// ── CHORSHANBA — Oyoq + Qorin (Chorshanba.txt) ──
// Maqsad: mushak massasini oshirish · Jihozlar: 2 ta 6 kg gantel va rezina · Reja: ~60–80 daqiqa (sovushsiz)
const wednesday: WorkoutDay = {
  weekday: 3,
  title: "Oyoq + qorin mushaklari",
  blocks: [
    {
      id: "wed-warmup",
      kind: "warmup",
      title: "Qizish",
      rounds: 1,
      items: [
        secs("march-or-light-jumps", 120),
        secs("high-knees-march", 120),
        secs("air-squat-warmup", 180),
        secs("lower-body-joint-rotations", 180),
      ],
      note: "Qizish sur'atida, bo'g'imlar va mushaklarni asosiy yuklamaga tayyorlash uchun.",
    },
    {
      id: "wed-squat",
      kind: "straight",
      title: "Oyoq — gantel bilan squat",
      rounds: 4,
      restSeconds: 90,
      items: [reps("dumbbell-squat", 12, 20)],
      note: "Tizzalar oyoq uchi yo'nalishida tursin, tovonni ko'tarmang. Setlar orasida 90 soniya dam oling.",
    },
    {
      id: "wed-rdl",
      kind: "straight",
      title: "Oyoq orqasi — Ruminiya deadlifti",
      rounds: 3,
      restSeconds: 90,
      items: [reps("dumbbell-romanian-deadlift", 12, 20)],
      note: "Chanoqni orqaga suring (hip hinge), bel tekis bo'lsin, son orqasi cho'zilishini his qiling.",
    },
    {
      id: "wed-calf",
      kind: "straight",
      title: "Boldir — gantel bilan boldir ko'tarish",
      rounds: 3,
      restSeconds: 60,
      items: [reps("dumbbell-calf-raise", 15, 25)],
      note: "Yuqori nuqtada 1 soniya to'xtab qattiq qising, nazorat bilan sekin tushiring.",
    },
    {
      id: "wed-triset-a",
      kind: "triset",
      title: "Oyoq triset A",
      rounds: 3,
      restSeconds: 120,
      items: [
        reps("reverse-lunge", 10, 12),
        reps("dumbbell-glute-bridge", 15, 20),
        reps("air-squat", 15, 20),
      ],
      note: "Uchta mashqni ketma-ket bajaring. Aylana tugagach 2 daqiqa dam oling.",
    },
    {
      id: "wed-triset-b",
      kind: "triset",
      title: "Oyoq triset B",
      rounds: 2,
      restSeconds: 120,
      items: [
        reps("band-kickback", 12, 15),
        reps("single-leg-calf-raise", 12, 20),
        secs("wall-sit", 35),
      ],
      note: "Har aylana tugagach 2 daqiqa dam oling.",
    },
    {
      id: "wed-abs-triset",
      kind: "triset",
      title: "Qorin triset",
      rounds: 3,
      restSeconds: 120,
      items: [
        secs("plank", 35),
        reps("lying-knee-tuck", 12, 15),
        reps("bicycle-crunch", 12, 15),
      ],
      note: "Uch mashq ketma-ket. Har aylana tugagach 2 daqiqa dam oling.",
    },
  ],
};

export const DEFAULT_PROGRAM: Program = {
  1: monday,
  3: wednesday,
  4: empty(4),
  6: empty(6),
};
