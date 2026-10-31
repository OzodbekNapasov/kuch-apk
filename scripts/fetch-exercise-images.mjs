// free-exercise-db (github.com/yuhonas/free-exercise-db, The Unlicense — public domain)
// reposidan mos mashqlar uchun boshlang'ich/yakuniy holat rasmlarini yuklab oladi.
// Hotlink qilinmaydi: rasmlar public/exercises/<id>/0.jpg, 1.jpg ga saqlanadi (offline ishlashi uchun)
// va src/data/imageManifest.json yangilanadi. Bu — internet yo'q paytdagi zaxira ko'rinish
// (internet bo'lsa src/data/videos.ts dagi demo video ko'rsatiladi).
//
// Har mos kelish ko'zdan kechirilgan. Mos rasm yo'q mashqlar (wall-sit, high-knees-march, single-leg-calf-raise,
// march-or-light-jumps, bodyweight-bent-over-row, isometric-curl-hold, alternating-iso-hold-curl, diaphragmatic-breathing) bu ro'yxatda yo'q —
// ular uchun src/data/poses.ts dagi stick figure ishlatiladi.
//
// Ishga tushirish: npm run images
import fs from "node:fs/promises";
import path from "node:path";

const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

/** mening id → [free-exercise-db id, sifat izohi, ixtiyoriy: qaysi kadrlar (standart [0, 1])] */
export const IMAGE_MAP = {
  // Dushanba — qizish
  "shoulder-rolls-arm-swings": ["Shoulder_Circles", "aniq (yelka aylantirish)"],
  "easy-pushup": ["Incline_Push-Up", "o'xshash: devor o'rniga quti"],
  "band-warmup-pulls": ["Band_Pull_Apart", "aniq"],
  // Dushanba — asosiy
  "dumbbell-floor-press": ["Dumbbell_Floor_Press", "aniq"],
  pushup: ["Pushups", "aniq"],
  "dumbbell-floor-fly": ["Dumbbell_Flyes", "o'xshash: qo'l harakati bir xil, lekin skameykada (polda bajariladigani bazada yo'q)"],
  "dumbbell-shoulder-press": ["Dumbbell_Shoulder_Press", "aniq (o'tirib)"],
  "lateral-raise": ["Side_Lateral_Raise", "aniq"],
  "band-face-pull": ["Face_Pull", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "one-arm-overhead-extension": ["Dumbbell_One-Arm_Triceps_Extension", "aniq"],
  "band-triceps-pushdown": ["Triceps_Pushdown_-_Rope_Attachment", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "close-grip-pushup": ["Push-Ups_-_Close_Triceps_Position", "aniq"],
  "band-chest-press": ["Standing_Cable_Chest_Press", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "slow-negative-pushup": ["Pushups", "o'xshash: oddiy otjimaniya rasmi (tempo ekranda ko'rsatiladi)"],
  // Chorshanba — qizish
  "air-squat-warmup": ["Bodyweight_Squat", "aniq"],
  "lower-body-joint-rotations": ["Standing_Hip_Circles", "aniq (chanoq aylantirish)"],
  // Chorshanba — asosiy va trisetlar
  "dumbbell-squat": ["Dumbbell_Squat", "aniq"],
  "dumbbell-romanian-deadlift": ["Stiff-Legged_Dumbbell_Deadlift", "aniq"],
  "dumbbell-calf-raise": ["Standing_Dumbbell_Calf_Raise", "aniq"],
  "reverse-lunge": ["Dumbbell_Rear_Lunge", "aniq"],
  "dumbbell-glute-bridge": ["Butt_Lift_Bridge", "aniq"],
  "air-squat": ["Bodyweight_Squat", "aniq"],
  "band-kickback": ["Hip_Extension_with_Bands", "aniq (tik turib, rezina bilan)"],
  plank: ["Plank", "aniq — faqat plank holati (0-kadrda tizzada o'tirgan)", [1]],
  "lying-knee-tuck": ["Leg_Pull-In", "aniq (yotib, tizzalar ko'krakka)"],
  "bicycle-crunch": ["Air_Bike", "aniq"],
  // Payshanba — qizish
  "shoulder-elbow-circles": ["Elbow_Circles", "aniq (tirsak aylantirish)"],
  // Payshanba — orqa va orqa yelka
  "dumbbell-bent-over-row": ["Bent_Over_Two-Dumbbell_Row", "aniq"],
  "seated-band-row": ["Seated_Cable_Rows", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "one-arm-dumbbell-row": ["One-Arm_Dumbbell_Row", "aniq (stul o'rniga skameyka)"],
  "bent-over-reverse-fly": ["Seated_Bent-Over_Rear_Delt_Raise", "aniq (o'tirib egilgan varianti)"],
  "band-wide-row": ["Cable_Rope_Rear-Delt_Rows", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  // Payshanba — biceps
  "alternating-dumbbell-curl": ["Dumbbell_Alternate_Bicep_Curl", "aniq"],
  "hammer-curl": ["Hammer_Curls", "aniq"],
  "band-biceps-curl": ["Standing_Biceps_Cable_Curl", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "slow-eccentric-curl": ["Dumbbell_Bicep_Curl", "aniq (tempo ekranda ko'rsatiladi)"],
  // Payshanba — sovush
  "childs-pose-lat-stretch": ["Childs_Pose", "aniq"],
  "standing-biceps-stretch": ["Standing_Biceps_Stretch", "aniq"],
  "cross-body-shoulder-stretch": ["Shoulder_Stretch", "aniq"],
  // Shanba
  "goblet-squat": ["Goblet_Squat", "aniq"],
  "bulgarian-split-squat": ["Split_Squat_with_Dumbbells", "aniq"],
  "walking-lunge": ["Dumbbell_Lunges", "aniq"],
  "glute-bridge": ["Butt_Lift_Bridge", "aniq"],
  "anchored-band-curl": ["Standing_One-Arm_Cable_Curl", "o'xshash: rezina o'rniga kabel, harakat bir xil"],
  "dumbbell-triceps-kickback": ["Tricep_Dumbbell_Kickback", "aniq"],
  "dumbbell-upright-row": ["Standing_Dumbbell_Upright_Row", "aniq"],
};

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  const root = process.cwd();
  const exercisesDir = path.join(root, "public", "exercises");
  // Qaysi papka qaysi manbadan yuklangani (saytga chiqmasligi uchun public/ dan tashqarida).
  const sourcesFile = path.join(root, "scripts", "image-sources.json");
  const sources = JSON.parse(await fs.readFile(sourcesFile, "utf8").catch(() => "{}"));
  const manifest = {};
  let ok = 0;
  // Ro'yxatdan chiqarilgan mashqlarning eski rasmlari o'chiriladi.
  for (const id of await fs.readdir(exercisesDir).catch(() => [])) {
    if (!(id in IMAGE_MAP)) {
      await fs.rm(path.join(exercisesDir, id), { recursive: true, force: true });
      console.log(`− ${id} (ro'yxatda yo'q)`);
    }
  }
  for (const [id, [srcId, , frames = [0, 1]]] of Object.entries(IMAGE_MAP)) {
    const dir = path.join(exercisesDir, id);
    // Manba o'zgargan bo'lsa — eski rasmlar qayta yuklanadi.
    if (sources[id] !== srcId) await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
    try {
      for (const n of frames) {
        const file = path.join(dir, `${n}.jpg`);
        try {
          await fs.access(file);
        } catch {
          await download(`${BASE}${srcId}/${n}.jpg`, file);
        }
      }
      sources[id] = srcId;
      manifest[id] = frames.map((n) => `/exercises/${id}/${n}.jpg`);
      ok++;
      console.log(`✓ ${id} ← ${srcId}`);
    } catch (e) {
      console.warn(`✗ ${id}: ${e.message}`);
    }
  }
  for (const id of Object.keys(sources)) if (!(id in IMAGE_MAP)) delete sources[id];
  await fs.writeFile(sourcesFile, JSON.stringify(sources, null, 2) + "\n");
  await fs.writeFile(path.join(root, "src", "data", "imageManifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\n${ok}/${Object.keys(IMAGE_MAP).length} ta mashq uchun rasm tayyor.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
