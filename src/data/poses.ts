import type { FigureSpec, Pose } from "@/components/StickFigure";

/**
 * Mos rasm topilmagan mashqlar uchun stick-figure pozalari (A ↔ B). Mashq qo'shilganda shu yerga uning pozasi yoziladi;
 * pozasi yo'q mashqlar "default" figurani oladi.
 * Burchaklar: 0° pastga, 90° oldinga, 180° yuqoriga, −90° orqaga. Yer: y = 186, to'piq ~182.
 */

const ANKLE_Y = 182;

const stand = (over: Partial<Pose> = {}): Pose => ({
  anchor: { joint: "ankleN", at: [100, ANKLE_Y] },
  torso: 180,
  arms: [
    [6, 12],
    [-6, -2],
  ],
  legs: [
    [2, 0],
    [-2, 0],
  ],
  ...over,
});

// Egilgan holat (Payshanba): gavda 45° oldinga (135°), tizzalar yengil bukilgan.
const hinge = (arms: Pose["arms"]): Pose => ({
  anchor: { joint: "ankleN", at: [104, ANKLE_Y] },
  torso: 135,
  head: 10,
  arms,
  legs: [
    [22, -8],
    [18, -10],
  ],
});

export const FIGURES: Record<string, FigureSpec> = {
  // Foydalanuvchi mashqlari va zaxira uchun
  default: {
    a: stand(),
    b: stand({ arms: [[14, 30], [-10, -4]] }),
    duration: 3,
  },

  // ───────── Dushanba: qizish ─────────
  "march-or-light-jumps": {
    a: {
      anchor: { joint: "hip", at: [100, 108] },
      torso: 182,
      arms: [
        [-35, 50],
        [35, 125],
      ],
      legs: [
        [70, -5],
        [-4, 0],
      ],
    },
    b: {
      anchor: { joint: "hip", at: [100, 108] },
      torso: 182,
      arms: [
        [35, 125],
        [-35, 50],
      ],
      legs: [
        [-4, 0],
        [70, -5],
      ],
    },
    duration: 1,
  },

  // ───────── Chorshanba: qizish ─────────
  // Tizzalar chanoq darajasigacha (son polga parallel), qarama-qarshi qo'l silkinadi
  "high-knees-march": {
    a: {
      anchor: { joint: "hip", at: [100, 108] },
      torso: 182,
      arms: [
        [-40, 55],
        [45, 135],
      ],
      legs: [
        [95, 2],
        [-4, 0],
      ],
    },
    b: {
      anchor: { joint: "hip", at: [100, 108] },
      torso: 182,
      arms: [
        [45, 135],
        [-40, 55],
      ],
      legs: [
        [-4, 0],
        [95, 2],
      ],
    },
    duration: 1.4,
  },

  // ───────── Chorshanba: asosiy ─────────
  // Bir oyoqda boldir ko'tarish: ikkinchi oyoq orqaga bukilgan, qo'l devorga tayangan
  "single-leg-calf-raise": {
    a: {
      anchor: { joint: "toeN", at: [111, ANKLE_Y] },
      torso: 180,
      arms: [
        [95, 90],
        [10, 20],
      ],
      legs: [
        [0, 0],
        [-8, -75],
      ],
      feet: [90, 90],
    },
    b: {
      anchor: { joint: "toeN", at: [111, ANKLE_Y] },
      torso: 180,
      arms: [
        [95, 90],
        [10, 20],
      ],
      legs: [
        [0, 0],
        [-8, -75],
      ],
      feet: [50, 90],
    },
    duration: 2,
    props: [{ type: "wall", x: 158, top: 20 }],
  },

  // Devorga suyanib o'tirish (ushlab turiladi): son polga parallel, tizza 90°, orqa devorda
  "wall-sit": {
    a: {
      anchor: { joint: "ankleN", at: [110, ANKLE_Y] },
      torso: 180,
      arms: [
        [90, 90],
        [88, 88],
      ],
      legs: [
        [90, 0],
        [92, 2],
      ],
    },
    b: {
      anchor: { joint: "ankleN", at: [110, ANKLE_Y] },
      torso: 180,
      head: 4,
      arms: [
        [84, 86],
        [82, 84],
      ],
      legs: [
        [90, 0],
        [92, 2],
      ],
    },
    duration: 4,
    props: [{ type: "wall", x: 65, top: 30 }],
  },

  // ───────── Payshanba ─────────
  // Vaznsiz egilib tortish: qo'llar osilgan → tirsaklar orqaga, kuraklar qisilgan
  "bodyweight-bent-over-row": {
    a: hinge([
      [2, 0],
      [-2, 0],
    ]),
    b: hinge([
      [-70, 0],
      [-66, 2],
    ]),
    duration: 2.5,
  },

  // 90° da ushlab turish: tirsak tanada, bilak polga parallel (deyarli harakatsiz — faqat qisish)
  "isometric-curl-hold": {
    a: stand({
      arms: [
        [4, 92],
        [0, 88],
      ],
    }),
    b: stand({
      arms: [
        [5, 86],
        [1, 83],
      ],
    }),
    duration: 3,
    props: [
      { type: "dumbbell", at: "handN" },
      { type: "dumbbell", at: "handF" },
    ],
  },

  // ───────── Shanba ─────────
  // Bir qo'l 90° da qotgan, ikkinchisi to'liq bukiladi va yoziladi
  "alternating-iso-hold-curl": {
    a: stand({
      arms: [
        [2, 8],
        [0, 88],
      ],
    }),
    b: stand({
      arms: [
        [6, 150],
        [0, 88],
      ],
    }),
    duration: 2.5,
    props: [
      { type: "dumbbell", at: "handN" },
      { type: "dumbbell", at: "handF" },
    ],
  },

  // Chalqancha yotib nafas: tizzalar bukilgan, qo'l qorinda; nafas olishda qorin biroz ko'tariladi
  "diaphragmatic-breathing": {
    a: {
      anchor: { joint: "hip", at: [92, 170] },
      torso: -90,
      arms: [
        [80, 106],
        [86, 112],
      ],
      legs: [
        [135, 10],
        [140, 12],
      ],
    },
    b: {
      anchor: { joint: "hip", at: [92, 170] },
      torso: -93,
      arms: [
        [78, 100],
        [84, 107],
      ],
      legs: [
        [135, 10],
        [140, 12],
      ],
    },
    duration: 10,
  },
};

export function figureFor(id: string): FigureSpec {
  return FIGURES[id] ?? FIGURES.default;
}
