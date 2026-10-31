import type { YouTubeRef } from "@/lib/youtube";

/**
 * Mashq ko'rinishi uchun qisqa (asosan 10–30 s) YouTube demo videolari — ovozsiz, cheksiz takrorlanadi.
 * Har biri YouTube qidiruvi orqali topilgan, oEmbed bilan tekshirilgan (mavjud, embed ruxsat etilgan, 16:9)
 * va kadrlari ko'zdan kechirilgan (2026-10-28). ID'larni o'ylab topmang: yangi mashq uchun ham shu tartibda qo'shiladi.
 * Izohda: kanal · video nomi.
 */
export const EXERCISE_VIDEOS: Record<string, YouTubeRef> = {
  // ── Dushanba: qizish ──
  "march-or-light-jumps": { id: "Ac8M_Osjy6s" }, // A Pocket Full of Exercise · Marching in Place
  "shoulder-rolls-arm-swings": { id: "X7NtgY9kCCM" }, // Rehab My Patient · Shoulder rolls
  "easy-pushup": { id: "EOf3cGIQpA4" }, // Leap Fitness · Wall Push-Ups
  "band-warmup-pulls": { id: "hfdWgmfNLXw" }, // Power Systems · Strength band pull apart
  // ── Dushanba: asosiy ──
  "dumbbell-floor-press": { id: "T0Y3OBF1bNI" }, // PureGym · Dumbbell Floor Press
  pushup: { id: "Env8gAr_QnE" }, // PureGym · Press Ups
  "dumbbell-floor-fly": { id: "bgC53-J-6gA" }, // PureGym · Dumbbell Floor Fly
  "dumbbell-shoulder-press": { id: "aI2hGzsAMXs" }, // PureGym · Dumbbell Shoulder Press
  "lateral-raise": { id: "z-kOn7flIZg" }, // PureGym · Lateral Raises
  "band-face-pull": { id: "toHfpKStJ48" }, // Onnit · Banded Face Pull
  "one-arm-overhead-extension": { id: "lUKXtm-i21U" }, // OPEX · Single Arm DB Overhead Tricep Extension
  "band-triceps-pushdown": { id: "p1pmKGJgcr0" }, // Dale Dymkoski · Resistance Band Tricep Pushdown
  "close-grip-pushup": { id: "VKEbp4SUKmg" }, // PureGym · Tricep Press Up
  "band-chest-press": { id: "9NGo4lZd65o" }, // RADCENTRE · Banded Chest Press
  "slow-negative-pushup": { id: "otG1M7Xl64I" }, // Bulldog Gear · Negative Push-Up
  // ── Chorshanba: qizish ──
  "high-knees-march": { id: "cSb5OP2cNYY" }, // Fitness Fit-Natics · Marching or High Knees
  "air-squat-warmup": { id: "l83R5PblSMA" }, // PureGym · Bodyweight squat
  "lower-body-joint-rotations": { id: "9WijvBkWGEo" }, // Fit For Keeps · Hip Circles
  // ── Chorshanba: asosiy va trisetlar ──
  "dumbbell-squat": { id: "OtOayZUX370" }, // Atomic Athlete · Dumbbell Front Squat
  "dumbbell-romanian-deadlift": { id: "xAL7lHwj30E" }, // Onnit Academy · Dumbbell Romanian Deadlift
  "dumbbell-calf-raise": { id: "hPA98_r-6e4" }, // Horton Barbell · Standing DB Calf Raises
  "reverse-lunge": { id: "xrPteyQLGAo" }, // PureGym · Reverse Lunge
  "dumbbell-glute-bridge": { id: "cruqsnAyU6A" }, // PureGym · Glute Bridge With A Dumbbell
  "air-squat": { id: "l83R5PblSMA" }, // PureGym · Bodyweight squat
  "band-kickback": { id: "pdP0uJXvc44" }, // OPEX · Standing Banded Kickback
  "single-leg-calf-raise": { id: "IphGZ8OlfYg" }, // PureGym · Single Leg Calf Raise
  "wall-sit": { id: "6Li55TURhVg" }, // PureGym · Wall Sit
  plank: { id: "q4rDeHYMcIg" }, // PureGym · Plank
  "lying-knee-tuck": { id: "Xz_IntYGGrs" }, // Formidable S&C · Lying Knee Tuck
  "bicycle-crunch": { id: "wnuLak2onoA" }, // PureGym · Bicycle crunch
  // ── Payshanba: qizish ── (2026-10-29 tekshirilgan)
  "shoulder-elbow-circles": { id: "YOcnebfJgeU" }, // The Kettlebell Dude · shoulder elbow circles
  "bodyweight-bent-over-row": { id: "pH3JPmuQf6k" }, // PhysioSpace · BodyWeight Bent Over Row
  // ── Payshanba: orqa va orqa yelka ──
  "dumbbell-bent-over-row": { id: "6gvmcqr226U" }, // PureGym · Dumbbell Bent Over Row
  "seated-band-row": { id: "IjcDCVPChB8" }, // Fitness My Life · Seated Row With Resistance Band
  "one-arm-dumbbell-row": { id: "ZRSGpBUVcNw" }, // PureGym · Single Arm Dumbbell Rows
  "bent-over-reverse-fly": { id: "evXOlgLTPCw" }, // daniellagimodierept · Bent Over Dumbbell Reverse Fly
  "band-wide-row": { id: "AhnOH_GSAWg" }, // The Fitness Life · Home rear delt row with band (door attachment)
  // ── Payshanba: biceps ──
  "alternating-dumbbell-curl": { id: "jcA6wqA2Qso" }, // One Minute Tutorial · Alternating Dumbbell Curls
  "hammer-curl": { id: "OPqe0kCxmR8" }, // One Minute Tutorial · Dumbbell Hammer Curls
  "band-biceps-curl": { id: "3g-1J2KkX_8" }, // FitnessBlender · Band Bicep Curl
  "slow-eccentric-curl": { id: "s3myFH0kx7M" }, // Elite Performance Institute · Eccentric Bicep Curl
  "isometric-curl-hold": { id: "wc0RMZdirU4" }, // The Millennial Sports Dropout · Dumbbell Isometric Curl
  // ── Payshanba: sovush ──
  "childs-pose-lat-stretch": { id: "2pkLUbN34GI" }, // Functional Bodybuilding · Childs Pose with Lat Stretch
  "standing-biceps-stretch": { id: "_pIFGnF7Mfg" }, // CTPO PhysicalTherapy · Standing Bicep Stretching
  "cross-body-shoulder-stretch": { id: "Pg0JvLSfWwM" }, // OriGym · Cross Body Shoulder Stretch
  "diaphragmatic-breathing": { id: "6YB0pv3iv0g" }, // Rehab My Patient · Diaphragmatic breathing lying
  // ── Shanba ── (2026-10-31 tekshirilgan)
  "goblet-squat": { id: "zBV3ceGyAxw" }, // PureGym · How To Do A Goblet squat
  "bulgarian-split-squat": { id: "TEXl2b3__S4" }, // PureGym · How To Do Bulgarian Split Squats
  "walking-lunge": { id: "mAgbXQdd4LM" }, // PureGym · How To Do Walking Lunges
  "glute-bridge": { id: "tqp5XQPpTxY" }, // PureGym · How To Do A Glute Bridge
  "anchored-band-curl": { id: "N-mj10Pd_8s" }, // Stack 52 · Resistance Band Bicep Curls Low Anchor
  "alternating-iso-hold-curl": { id: "23dy0yRf1I4" }, // Meta Health Training · Alternating Bicep Curl with Isometric Hold
  "dumbbell-triceps-kickback": { id: "JPmbMOu4IYw" }, // PureGym · How To Do A Tricep Kickback
  "dumbbell-upright-row": { id: "Rd5AsxOGqss" }, // PureGym · How To Do Dumbbell Upright Rows
};
