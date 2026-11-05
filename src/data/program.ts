import type { Prescription, Program, WorkoutDay } from "./types";

/*
 * Dastur foydalanuvchi bergan hujjatlardan. Qizish va sovush bloklari foydalanuvchi so'rovi bilan olib tashlangan.
 * Har kun: { weekday, title, blocks: Block[] } (Block — "warmup" | "triset" | "straight" | "cooldown").
 */

/** Foydalanuvchi so'rovi: takrorli mashqlar — 25 takror (diapazonsiz). Shanba bundan mustasno: hujjatdagi takrorlar. */
export const TARGET_REPS = 25;
/** Standart dasturda har blokda kamida 4 set / aylana (foydalanuvchi so'rovi; keyin 1–7 oralig'ida o'zi o'zgartiradi). */
export const MIN_ROUNDS = 4;
/** Foydalanuvchi so'rovi: set / aylana sonini 1 dan 7 gacha tanlash mumkin (Sozlamalar va Dastur sahifasi). */
export const ROUNDS_MIN = 1;
export const ROUNDS_MAX = 7;
/** Foydalanuvchi so'rovi: dam — trisetdan keyin doim 2 daqiqa, oddiy setlarda 1,5 daqiqa (blok oxirida ham). */
export const TRISET_REST_SEC = 120;
export const STRAIGHT_REST_SEC = 90;

const reps = (exerciseId: string, min: number, max: number = min): Prescription => ({ exerciseId, repsMin: min, repsMax: max });
const secs = (exerciseId: string, seconds: number): Prescription => ({ exerciseId, secondsMin: seconds, secondsMax: seconds });

// ── DUSHANBA — Push mashg'uloti (Dushanba_Push_Mashgulot_Dasturi.docx) ──
// Maqsad: mushak massasini oshirish · Jihozlar: 2 ta 6 kg gantel va rezina (qizishsiz)
const monday: WorkoutDay = {
  weekday: 1,
  title: "Push — ko'krak + yelka + triceps",
  blocks: [
    {
      id: "mon-chest",
      kind: "straight",
      title: "Ko'krak — asosiy mashqlar",
      rounds: 4,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("dumbbell-floor-press", TARGET_REPS), reps("pushup", TARGET_REPS), reps("dumbbell-floor-fly", TARGET_REPS)],
      note: "Fly mashqida tirsaklar biroz bukilgan bo'lsin. Yelkada noqulaylik sezilsa, mashqni to'xtating.",
    },
    {
      id: "mon-shoulders",
      kind: "triset",
      title: "Yelka triset",
      rounds: 4,
      restSeconds: TRISET_REST_SEC,
      items: [reps("dumbbell-shoulder-press", TARGET_REPS), reps("lateral-raise", TARGET_REPS), reps("band-face-pull", TARGET_REPS)],
      note: "Uch mashqni ketma-ket bajaring; har aylana tugagach 2 daqiqa dam oling. Pressda belni ortiqcha qayirmang, gantellarni siltamang.",
    },
    {
      id: "mon-triceps",
      kind: "triset",
      title: "Triceps triset",
      rounds: 4,
      restSeconds: TRISET_REST_SEC,
      items: [reps("one-arm-overhead-extension", TARGET_REPS), reps("band-triceps-pushdown", TARGET_REPS), reps("close-grip-pushup", TARGET_REPS)],
      note: "Har aylana tugagach 2 daqiqa dam oling. Bilak yoki yelka og'risa, tor otjimaniyani rezina bilan triceps yozishga almashtiring.",
    },
    {
      id: "mon-chest-final",
      kind: "triset",
      title: "Ko'krak — yakuniy triset",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [reps("band-chest-press", TARGET_REPS), reps("slow-negative-pushup", TARGET_REPS), reps("dumbbell-floor-press", TARGET_REPS)],
      note: "4 aylana bajaring. Mashqlar orasida qisqa tanaffus, aylana tugagach 2 daqiqa dam. Texnika buzilsa, takrorlarni kamaytiring.",
    },
  ],
};

// ── CHORSHANBA — Oyoq + Qorin (Chorshanba.txt) ──
// Maqsad: mushak massasini oshirish · Jihozlar: 2 ta 6 kg gantel va rezina (qizish va sovushsiz)
const wednesday: WorkoutDay = {
  weekday: 3,
  title: "Oyoq + qorin mushaklari",
  blocks: [
    {
      id: "wed-squat",
      kind: "straight",
      title: "Oyoq — gantel bilan squat",
      rounds: 4,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("dumbbell-squat", TARGET_REPS)],
      note: "Tizzalar oyoq uchi yo'nalishida tursin, tovonni ko'tarmang. Setlar orasida 1,5 daqiqa dam oling.",
    },
    {
      id: "wed-rdl",
      kind: "straight",
      title: "Oyoq orqasi — Ruminiya deadlifti",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("dumbbell-romanian-deadlift", TARGET_REPS)],
      note: "Chanoqni orqaga suring (hip hinge), bel tekis bo'lsin, son orqasi cho'zilishini his qiling.",
    },
    {
      id: "wed-calf",
      kind: "straight",
      title: "Boldir — gantel bilan boldir ko'tarish",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("dumbbell-calf-raise", TARGET_REPS)],
      note: "Yuqori nuqtada 1 soniya to'xtab qattiq qising, nazorat bilan sekin tushiring.",
    },
    {
      id: "wed-triset-a",
      kind: "triset",
      title: "Oyoq triset A",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [
        reps("reverse-lunge", TARGET_REPS),
        reps("dumbbell-glute-bridge", TARGET_REPS),
        reps("air-squat", TARGET_REPS),
      ],
      note: "Uchta mashqni ketma-ket bajaring. Aylana tugagach 2 daqiqa dam oling.",
    },
    {
      id: "wed-triset-b",
      kind: "triset",
      title: "Oyoq triset B",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [
        reps("band-kickback", TARGET_REPS),
        reps("single-leg-calf-raise", TARGET_REPS),
        secs("wall-sit", 35),
      ],
      note: "Har aylana tugagach 2 daqiqa dam oling.",
    },
    {
      id: "wed-abs-triset",
      kind: "triset",
      title: "Qorin triset",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [
        secs("plank", 35),
        reps("lying-knee-tuck", TARGET_REPS),
        reps("bicycle-crunch", TARGET_REPS),
      ],
      note: "Uch mashq ketma-ket. Har aylana tugagach 2 daqiqa dam oling.",
    },
  ],
};

// ── PAYSHANBA — Pull Day (Payshanba_Pull_Day_qollanma.docx) ──
// Maqsad: orqa, biceps, orqa yelka · Jihozlar: 2 ta 6 kg gantel va rezina (qizish va sovushsiz)
const thursday: WorkoutDay = {
  weekday: 4,
  title: "Pull — orqa + biceps + orqa yelka",
  blocks: [
    {
      id: "thu-bent-row",
      kind: "straight",
      title: "Orqa — gantellar bilan egilib tortish",
      rounds: 4,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("dumbbell-bent-over-row", TARGET_REPS)],
      note: "Bel tekis, chanoq orqada. Tezlik 1-1-3: tortish, 1 soniya qisish, 3 soniya tushirish. Setlar orasida 1,5 daqiqa dam.",
    },
    {
      id: "thu-seated-row",
      kind: "straight",
      title: "Orqa — rezina bilan o'tirib tortish",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("seated-band-row", TARGET_REPS)],
      note: "Rezinani oyoqlarga bir marta o'rang, poyabzal kiying. Gavda vertikal, qisqargan holatda 2 soniya ushlang.",
    },
    {
      id: "thu-one-arm-row",
      kind: "straight",
      title: "Orqa — bir qo'l bilan gantel tortish",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("one-arm-dumbbell-row", TARGET_REPS)],
      note: "Avval bir qo'l, darhol ikkinchi qo'l — keyin dam. Gantelni son tomon torting, gavda burilmasin.",
    },
    {
      id: "thu-rear-delt-triset",
      kind: "triset",
      title: "Triset A — orqa yelka",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [reps("band-face-pull", TARGET_REPS), reps("bent-over-reverse-fly", TARGET_REPS), reps("band-wide-row", TARGET_REPS)],
      note: "Uch mashq ketma-ket, oraliqda faqat jihoz almashtirish. Aylana tugagach 2 daqiqa dam. 6 kg og'ir bo'lsa, orqa yelka ko'tarishda tirsakni 90° ga buking.",
    },
    {
      id: "thu-biceps",
      kind: "straight",
      title: "Biceps — asosiy mashqlar",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("alternating-dumbbell-curl", TARGET_REPS), reps("hammer-curl", TARGET_REPS)],
      note: "Takrorlar har qo'lga. Tirsak tanaga yaqin, bel tebranmaydi; 3 soniyada tushiring.",
    },
    {
      id: "thu-biceps-triset",
      kind: "triset",
      title: "Triset B — biceps",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [
        reps("band-biceps-curl", TARGET_REPS),
        reps("slow-eccentric-curl", TARGET_REPS),
        { exerciseId: "isometric-curl-hold", secondsMin: 20, secondsMax: 30 },
      ],
      note: "Rezina curl → 4–5 soniyada tushiriladigan curl → 90° da ushlab turish. Aylana tugagach 2 daqiqa dam. Tirsakda og'riq bo'lsa, to'xtating.",
    },
  ],
};

// ── SHANBA — Oyoq + qo'llar + yelka (Shanba_mashgulot_dasturi_batafsil.docx) ──
// Maqsad: mushak massasini oshirish · Jihozlar: 6 kg gantellar, rezina, stul. Takrorlar — hujjatdagidek;
// dam va kamida 4 set — boshqa kunlar kabi (hujjatdagi dam vaqtlari foydalanuvchi so'rovi bilan olinmagan).
const saturday: WorkoutDay = {
  weekday: 6,
  title: "Oyoq + qo'llar + yelka",
  blocks: [
    {
      id: "sat-goblet",
      kind: "straight",
      title: "Oyoq — goblet squat",
      rounds: 4,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("goblet-squat", TARGET_REPS)],
      note: "Tizzalar oyoq uchi yo'nalishida, tovonlar yerda. 25 takror oxirida texnika buzilsa, 15–20 takrorda to'xtang. Setlar orasida 1,5 daqiqa dam oling.",
    },
    {
      id: "sat-bulgarian",
      kind: "straight",
      title: "Oyoq — bolgar split squat",
      rounds: MIN_ROUNDS,
      restSeconds: STRAIGHT_REST_SEC,
      items: [reps("bulgarian-split-squat", 12)],
      note: "Takrorlar har oyoqqa. Stul sirpanmasin va ag'darilmasin; muvozanat qiyin bo'lsa, devor yonida gantelsiz bajaring. Setlar orasida 1,5 daqiqa dam oling.",
    },
    {
      id: "sat-legs-triset",
      kind: "triset",
      title: "Oyoq triset",
      rounds: 4,
      restSeconds: TRISET_REST_SEC,
      items: [reps("walking-lunge", 40), reps("glute-bridge", 20), reps("dumbbell-calf-raise", 30)],
      note: "Uch mashq ketma-ket; yurishda 40 qadam jami (har oyoqqa 20). Aylana tugagach 2 daqiqa dam. Yurish og'ir bo'lsa, avval 20 qadamdan boshlang.",
    },
    {
      id: "sat-biceps-triset",
      kind: "triset",
      title: "Biceps triset",
      rounds: 4,
      restSeconds: TRISET_REST_SEC,
      items: [reps("alternating-dumbbell-curl", 30), reps("anchored-band-curl", 15), reps("alternating-iso-hold-curl", 2 * 10)],
      note: "Takrorlar har qo'lga. Oxirgi mashq 2×10: bir gantel 90° da turadi, ikkinchisi 10 marta ko'tariladi, so'ng almashtirasiz. Aylana tugagach 2 daqiqa dam.",
    },
    {
      id: "sat-triceps-triset",
      kind: "triset",
      title: "Triceps triset",
      rounds: MIN_ROUNDS,
      restSeconds: TRISET_REST_SEC,
      items: [reps("one-arm-overhead-extension", 10 + 15), reps("band-triceps-pushdown", 20), reps("dumbbell-triceps-kickback", 15)],
      note: "Bosh ortidan yozish har qo'lga 10 + 15 takror. Aylana tugagach 2 daqiqa dam. Yelka yoki tirsakda og'riq bo'lsa, to'xtating.",
    },
    {
      id: "sat-shoulders-triset",
      kind: "triset",
      title: "Yelka triset",
      rounds: 4,
      restSeconds: TRISET_REST_SEC,
      items: [reps("bent-over-reverse-fly", 15), reps("lateral-raise", 15), reps("dumbbell-upright-row", 15)],
      note: "Uch mashq ketma-ket; aylana tugagach 2 daqiqa dam. 6 kg yon tomonga ko'tarishda og'ir bo'lsa, yengilroq yuk yoki rezina oling. Payshanbada orqa yelka ishlagan: charchoq yoki og'riq bo'lsa, birinchi mashqni kamaytiring.",
    },
  ],
};

export const DEFAULT_PROGRAM: Program = {
  1: monday,
  3: wednesday,
  4: thursday,
  6: saturday,
};
