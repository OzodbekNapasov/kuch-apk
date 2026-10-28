# Vazifa: "Kuch" — shaxsiy uy mashg'ulotlari platformasi

Sen tajribali full-stack dasturchisan. Menga telefonda mashq paytida ishlatiladigan shaxsiy mashg'ulot veb-ilovasini (PWA) noldan qurib ber. Quyidagi talablarni to'liq bajar, noaniq joy bo'lsa eng mantiqiy yechimni tanla va oxirida qanday qaror qilganingni yozib qo'y.

---

## 1. Kontekst

- Men: 180 sm, 60 kg, maqsad — massa olish.
- Jihozlar: 2 ta 6 kg gantel va rezina lenta (rezina). Boshqa jihoz yo'q.
- Jadval: haftasiga 4 kun — **Dushanba, Chorshanba, Payshanba, Shanba**. Qolgan kunlar dam.
- Har mashg'ulot **60–75 daqiqa** davom etishi kerak.
- Usul: **triset** — 3 mashq ketma-ket dam olmasdan, keyin aylanishlar orasida dam.
- Ilova faqat men uchun, ro'yxatdan o'tish/login kerak emas.
- Butun interfeys **o'zbek tilida (lotin yozuvi)**.

---

## 2. Texnologiyalar

- **Next.js (App Router) + TypeScript (strict) + Tailwind CSS**
- Holat boshqaruvi: **Zustand** (`persist` middleware bilan localStorage'ga)
- Grafiklar: **Recharts**
- Ikonkalar: **lucide-react**
- Testlar: **Vitest** (sof funksiyalar uchun)
- Backend va baza **yo'q**: mashqlar ma'lumoti statik TS faylda, tarix/sozlamalar localStorage'da
- **PWA**: manifest + service worker (masalan `@ducanh2912/next-pwa` yoki qo'lda yozilgan SW). Ilova bosh ekranga o'rnatilsin va internetsiz to'liq ishlasin (YouTube videolardan tashqari)
- Deploy: **Vercel**ga tayyor

---

## 3. Mashg'ulot dasturi

`src/data/program.ts` fayliga shu holicha kirit. Har mashq uchun quyidagilarni o'zing to'ldir: o'zbekcha nom, inglizcha nom (qidiruv uchun), ishlaydigan mushaklar, 3–4 qatorli to'g'ri bajarish texnikasi, 2–3 ta keng tarqalgan xato, nafas olish bo'yicha 1 qator maslahat.

### DUSHANBA — Ko'krak + orqa + triceps
| Triset | Aylanish | Mashq 1 | Mashq 2 | Mashq 3 |
|---|---|---|---|---|
| 1 | 4 | Yerda yotib gantel press — 12–15 | Yerda yotib gantel yoyish — 12–15 | Oyoqni stulga qo'yib push-up — maks |
| 2 | 4 | Engashib gantel tortish — 12–15 | Rezinani o'tirib tortish — 15 | Bir qo'llab gantel tortish — 12 (har qo'lga) |
| 3 | 3 | Boshdan oshirib gantel yozish — 12–15 | Rezina bilan triceps pastga itarish — 15–20 | Tor push-up — maks |

### CHORSHANBA — Son (oldi) + dumba + boldir
| Triset | Aylanish | Mashq 1 | Mashq 2 | Mashq 3 |
|---|---|---|---|---|
| 1 | 4 | Goblet squat (3 soniya tushish) — 15–20 | Bolgar split squat — 12 (har oyoqqa) | Sakrab squat — 15 |
| 2 | 3 | Gantel bilan lunge — 12 (har oyoqqa) | Glute bridge (gantel qorin ustida) — 15–20 | Rezina bilan yonga yurish — 15 (har tomonga) |
| 3 | 3 | Ikki oyoqda boldir ko'tarish — 20–25 | Bir oyoqda boldir ko'tarish — 15 (har oyoqqa) | Qadamda boldir ko'tarish — 30 soniya |

### PAYSHANBA — Yelka + orqa + biceps + bilak
| Triset | Aylanish | Mashq 1 | Mashq 2 | Mashq 3 |
|---|---|---|---|---|
| 1 | 4 | Gantel yelka press — 12 | Yonga ko'tarish — 12–15 | Engashib orqa yelkaga yoyish — 15 |
| 2 | 3 | Rezina face pull — 15–20 | Gantel shrug — 15–20 | Rezina bilan yuqoridan pastga tortish — 15 |
| 3 | 4 | Gantel bukish — 12 | Bolg'a usulida bukish — 12 | Rezina bilan bukish — 15–20 |
| Oddiy setlar | 3 | Bilak bukish — 15–20 | Teskari bilak bukish — 15 | — |

### SHANBA — Son (orqasi) + dumba + boldir + press
| Triset | Aylanish | Mashq 1 | Mashq 2 | Mashq 3 |
|---|---|---|---|---|
| 1 | 4 | Gantel bilan rumin tortishi — 12–15 | Bir oyoqli rumin tortishi — 10 (har oyoqqa) | Bir oyoqli glute bridge — 12 (har oyoqqa) |
| 2 | 3 | Sumo squat — 15–20 | Rezina bilan oyoq orqaga tepish — 15 (har oyoqqa) | Wall sit — 40–60 soniya |
| 3 | 3 | Yotib oyoq ko'tarish — 15 | Rus buralishi — 20 | Plank — 40–60 soniya |

### Isinish (har kun boshida, ~10 daqiqa, vaqt bo'yicha)
Har harakat 45–60 soniya:
- Umumiy: o'rinda yurish/yengil yugurish, jumping jack, bo'yin aylantirish, yelka va qo'l aylantirish, tana burilishi, havoda squat.
- Yuqori tana kunlari qo'shimcha: rezina bilan yelka "dislocate", devorga push-up.
- Oyoq kunlari qo'shimcha: oyoqni oldinga-orqaga va yonga silkitish, tos aylantirish.

### Cho'zilish (har kun oxirida, ~8–10 daqiqa)
Shu kun ishlagan mushaklar uchun 5–6 ta statik cho'zilish, har biri 30–45 soniya (bir tomonlama bo'lsa har tomonga).

### Taxminiy vaqt (tekshirish uchun)
Dushanba: isinish 10 + triset 1 ≈ 16 + triset 2 ≈ 18 + triset 3 ≈ 12 + cho'zilish 8 ≈ **64 daqiqa**. Boshqa kunlar ham 60–75 oralig'ida chiqishi kerak. Chiqmasa — menga ayt va aylanish sonini oshirishni taklif qil.

---

## 4. Data model (TypeScript)

Shu tiplardan boshla, kerak bo'lsa kengaytir:

```ts
type Equipment = "gantel" | "rezina" | "tana_vazni" | "stul" | "devor";
type Measure = "reps" | "time";
type Weekday = 1 | 3 | 4 | 6; // Dushanba, Chorshanba, Payshanba, Shanba

interface Exercise {
  id: string;                 // "goblet-squat"
  nameUz: string;
  nameEn: string;             // YouTube qidiruv uchun
  measure: Measure;
  muscles: string[];
  equipment: Equipment[];
  perSide: boolean;           // "har oyoqqa / har qo'lga"
  tempo?: string;             // "3-1-1"
  cues: string[];             // texnika
  mistakes: string[];
  breathing: string;
  animation: { type: "frames"; frames: string[] } | { type: "svg"; component: string };
}

interface Prescription {
  exerciseId: string;
  repsMin?: number; repsMax?: number; // reps uchun; "maks" bo'lsa repsMax = undefined, toFailure = true
  toFailure?: boolean;
  secondsMin?: number; secondsMax?: number; // time uchun
}

interface Block {
  id: string;
  kind: "warmup" | "triset" | "straight" | "cooldown";
  title: string;
  rounds: number;
  items: Prescription[];
}

interface WorkoutDay {
  weekday: Weekday;
  title: string;              // "Ko'krak + orqa + triceps"
  blocks: Block[];
}

// Mashg'ulot dvigateli uchun "tekislangan" qadamlar
type Step =
  | { kind: "prepare"; seconds: number; next: Prescription }
  | { kind: "work"; blockId: string; round: number; index: number; side?: "chap" | "o'ng"; p: Prescription }
  | { kind: "transition"; seconds: number; next: Prescription }
  | { kind: "rest"; seconds: number; reason: "round" | "block"; next?: Prescription }
  | { kind: "done" };

interface SetLog { exerciseId: string; date: string; round: number; side?: string; reps?: number; seconds?: number; }
interface SessionLog { id: string; date: string; weekday: Weekday; startedAt: number; endedAt: number; sets: SetLog[]; completed: boolean; rpe?: number; note?: string; }
interface BodyWeightLog { date: string; kg: number; }
```

---

## 5. Mashg'ulot dvigateli (eng muhim qism)

- `buildSession(day: WorkoutDay, settings: Settings): Step[]` — **sof funksiya**. Kunni qadamlar ketma-ketligiga aylantiradi: isinish → har blok, har aylanish, har mashq (`perSide` bo'lsa chap/o'ng alohida qadam) → triset ichida `transition` → aylanishdan keyin `rest` (round) → bloklar orasida `rest` (block) → cho'zilish → `done`. Oxirgi aylanishdan keyin "round" dami emas, "block" dami qo'yilsin.
- `estimateDuration(steps, settings): number` — sof funksiya. Reps mashqlari uchun 1 qaytarish ≈ 3 soniya (tempo berilgan bo'lsa tempo yig'indisi), "maks" ≈ 40 soniya.
- Pleer holati `useReducer` yoki Zustand bilan: `currentStepIndex`, `status: "idle" | "running" | "paused" | "finished"`, `stepStartedAt`, `pausedElapsed`.
- **Taymer aniqligi:** soniyalarni `setInterval` bilan sanama. `Date.now()`/`performance.now()` asosida qolgan vaqtni hisobla, ekran `requestAnimationFrame` yoki 250 ms interval bilan yangilansin. Shunda telefon ekrani bloklanib qaytganda ham vaqt to'g'ri bo'ladi.
- Holat har o'zgarishda localStorage'ga yozilsin. Sahifa yangilansa yoki ilova yopilib ochilsa, "Mashg'ulotni davom ettirasizmi?" chiqib, aynan shu qadamdan tiklansin.

---

## 6. Ekranlar

### 6.1 Bosh sahifa (`/`)
- Bugungi kun Asia/Tashkent vaqti bo'yicha aniqlanadi.
- Mashg'ulot kuni bo'lsa: kun nomi, mushak guruhlari, bloklar ro'yxati, **taxminiy davomiylik**, katta "Boshlash" tugmasi.
- Dam kuni: "Bugun dam — mushaklar dam olishda o'sadi" + keyingi mashg'ulot kuni va qisqa ko'rinishi.
- Haftalik chiziq: 7 kun, bajarilganlari belgilangan, streak soni.
- Istalgan kunni qo'lda tanlab boshlash imkoniyati.

### 6.2 Kun ko'rinishi (`/day/[weekday]`)
- Barcha bloklar va mashqlar kartochkalari: animatsiya, retseptura, "Texnika" ochiladigan qismi, video tugmasi.

### 6.3 Mashg'ulot rejimi (`/workout`) — bir qo'lda, terli qo'l bilan ishlatiladigan
- Tepada: umumiy o'tgan vaqt, progress chizig'i (qadamlar bo'yicha %), "Triset 2 · Aylanish 3/4 · Mashq 2/3".
- **Work (reps):** katta animatsiya, mashq nomi, maqsad ("12–15", "har oyoqqa", "maks"), o'tgan safargi natija ("O'tgan safar: 14"), qaytarishlarni tez kiritish (− / + tugmalari, standart qiymat = o'tgan safargi yoki diapazon o'rtasi), katta "Bajardim" tugmasi.
- **Work (time):** 3-2-1 tayyorlanish, keyin katta doira shaklidagi orqaga sanovchi taymer, tugagach avtomatik keyingi qadam.
- **Transition:** 10 soniya (sozlanadi), keyingi mashq animatsiyasi va nomi.
- **Rest:** katta doira taymer, "+15 s", "−15 s", "O'tkazib yuborish", ostida "Keyingi:" kartochkasi.
- Pastda: "Oldingi", "Pauza/Davom", "Keyingi", "Tugatish" (tasdiqlash bilan).
- Tugagach: xulosa ekrani — davomiylik, bajarilgan setlar, jami qaytarishlar, shaxsiy rekordlar (yangi maksimum bo'lsa belgilansin), RPE (1–10) va izoh kiritish, "Saqlash".

### 6.4 Progress (`/progress`)
- Mashq tanlanadi → har mashg'ulotdagi jami/maksimal qaytarish grafigi.
- Kalendar ko'rinishi (oyma-oy), haftalik hajm (jami setlar) grafigi.
- Tana vazni: kiritish formasi (sana + kg) va grafigi, oxirgi 4 hafta o'rtacha o'zgarish ("+0,3 kg/hafta").
- Agar 3 hafta ketma-ket vazn oshmasa: "Vazn o'smayapti — kunlik ovqatni biroz ko'paytirish kerak bo'lishi mumkin" eslatmasi.

### 6.5 Dastur tahrirlovchisi (`/program`)
- Kun → blok → mashqlarni tahrirlash: aylanish soni, qaytarish diapazoni, mashqni almashtirish (mavjud kutubxonadan), yangi mashq qo'shish, tartibini o'zgartirish.
- "Standart dasturga qaytarish" tugmasi.

### 6.6 Sozlamalar (`/settings`)
- Aylanishlar orasidagi dam (standart 90 s), bloklar orasidagi dam (120 s), triset ichidagi o'tish (10 s), tayyorlanish (3 s).
- Ovoz, ovoz balandligi, tebranish, ovozli sanash yoq/o'chir.
- Ma'lumotlar: barcha ma'lumotni JSON qilib **eksport/import**, hammasini tozalash (ikki marta tasdiqlash bilan).

---

## 7. Animatsiyalar

1. Avval **github.com/yuhonas/free-exercise-db** reposini tekshir: unda ko'p mashqlar uchun boshlang'ich va yakuniy holat rasmlari bor. **Litsenziyasini tekshir.** Mos kelsa, mening mashqlarimga mos rasmlarni topib `public/exercises/<id>/0.jpg, 1.jpg` qilib yuklab ol (hotlink qilma — offline ishlashi kerak) va ikki kadrni ~0,8 soniyada silliq almashtir (crossfade).
2. Mos rasm topilmagan mashqlar uchun **SVG + CSS keyframes** bilan toza chiziqli odam (stick figure) animatsiyasini o'zing chiz: bo'g'imlar to'g'ri aylansin, harakat yo'nalishi aniq ko'rinsin, gantel/rezina ham chizilsin, qorong'i fonda yaxshi ko'rinsin. Umumiy `<StickFigure pose={...} />` komponenti va pozalar orasida interpolatsiya qilish yondashuvini ishlat, har mashq uchun alohida qo'lda chizma.
3. `prefers-reduced-motion` yoqilgan bo'lsa animatsiya to'xtab, ikki kadr yonma-yon ko'rinsin.
4. Oxirida menga jadval ber: qaysi mashqqa qaysi manba (rasm / SVG) ishlatildi va qaysilari sifatsiz chiqdi.

---

## 8. YouTube texnika videolari

- **Video ID'larni o'zingdan to'qib chiqarma** — ular buzilgan bo'lib chiqadi.
- Standart holatda "To'g'ri bajarish videosi" tugmasi YouTube qidiruvini yangi oynada ochadi: `https://www.youtube.com/results?search_query=<nameEn> proper form`.
- Har mashqqa o'zim havola qo'yib saqlay olay. Parser quyidagilarni tushunsin: `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/shorts/`, `m.youtube.com`, `&t=` vaqt belgisi bilan.
- Havola saqlangan bo'lsa, video ilova ichida modal oynada `youtube-nocookie.com/embed/<id>` orqali ochiladi (vaqt belgisi `start=` ga o'tkazilsin).
- Internet yo'q bo'lsa: "Video uchun internet kerak" xabari, ilova buzilmasin.
- Saqlangan havolalar umumiy JSON eksport/importga kirsin.

---

## 9. Ovoz, tebranish, ekran

- **Ovoz:** Web Audio API bilan sintez qilingan beep (fayl kerak emas). Oxirgi 3 soniyada qisqa beep, 0 da uzunroq. Ixtiyoriy: `speechSynthesis` bilan keyingi mashq nomini o'qish (o'zbek ovozi bo'lmasa o'chiq tursin).
- **iOS:** AudioContext birinchi tegishda "unlock" qilinsin ("Boshlash" tugmasida).
- **Tebranish:** `navigator.vibrate` mavjudligini tekshir; iOS'da yo'q — o'rniga ekran qisqa yonib-o'chsin (visual flash).
- **Ekran o'chmasin:** Screen Wake Lock API, sahifa qayta ko'rinadigan bo'lganda (`visibilitychange`) qayta so'ralsin. Qo'llab-quvvatlanmasa jim o'tib ketsin.

---

## 10. Progressiv yuklama (massa uchun)

- Mashq natijasi 2 ta ketma-ket mashg'ulotda diapazonning **yuqori chegarasiga** yetsa (barcha aylanishlarda), mashq kartochkasida eslatma chiqsin: "Qiyinlashtirish vaqti: tushishni 3–4 soniyaga sekinlashtiring, qalinroq rezina qo'shing yoki aylanish qo'shing."
- Bosh sahifada "Bu hafta qiyinlashtirish kerak bo'lgan mashqlar" ro'yxati.

---

## 11. Dizayn

- Qorong'i rejim standart, yorug' rejim ham bo'lsin (tizimga mos + qo'lda almashtirish).
- Bitta yorqin aksent rang (masalan, energik yashil yoki to'q sariq), qolgani neytral.
- Mashg'ulot ekranida: taymer raqamlari kamida 72px, tugmalar kamida 56px balandlik, keng bosish maydonlari, mayda matn yo'q.
- 360px kenglikdagi telefonda ham gorizontal scroll bo'lmasin. Gorizontal holatda ham ishlasin.
- Animatsiyalar silliq, lekin batareyani ko'p yemasin (keraksiz qayta renderlarni oldini ol).
- PWA ikonkasi (gantel ko'rinishida, oddiy SVG'dan yaratilgan 192/512 px) va splash rangi.

---

## 12. Loyiha tuzilmasi (taklif)

```
src/
  app/            # sahifalar: /, /day/[weekday], /workout, /progress, /program, /settings
  components/     # Timer, ExerciseCard, ExerciseAnimation, StickFigure, VideoModal, RepCounter ...
  data/           # program.ts, exercises.ts, warmups.ts, cooldowns.ts
  engine/         # buildSession.ts, estimateDuration.ts, progression.ts (+ *.test.ts)
  lib/            # audio.ts, wakeLock.ts, youtube.ts (+ youtube.test.ts), date.ts
  store/          # Zustand store'lar (settings, history, program, activeSession)
public/
  exercises/      # mashq rasmlari
  icons/
```

Loyiha ildizida `CLAUDE.md` yarat: loyiha maqsadi, tuzilmasi, buyruqlar va kod qoidalari qisqacha.

---

## 13. Ish tartibi (bosqichlar)

Har bosqich oxirida `npm run build`, `npm run lint` va `npm test` xatosiz o'tishi shart. Har bosqichdan keyin qisqa hisobot ber.

1. Loyiha sozlash, tiplar, `program.ts` va mashqlar kutubxonasi (barcha texnika matnlari bilan).
2. `buildSession`, `estimateDuration`, `progression` + Vitest testlari. Har kun uchun taxminiy vaqtni chiqarib ko'rsat.
3. Mashg'ulot pleeri: holat mashinasi, taymerlar, tiklash.
4. Ovoz, tebranish, wake lock.
5. Animatsiyalar (rasm + SVG).
6. YouTube moduli.
7. Tarix, progress, tana vazni, grafiklar.
8. Dastur tahrirlovchisi va sozlamalar, eksport/import.
9. PWA va offline rejim.
10. Sayqallash: dizayn, mobil tekshiruv, kirish imkoniyati (aria-label, kontrast).

---

## 14. Qabul qilish mezonlari (oxirida o'zing tekshirib, natijasini yoz)

- [ ] Bugungi kun Toshkent vaqti bo'yicha to'g'ri aniqlanadi
- [ ] Har 4 kun uchun taxminiy vaqt 60–75 daqiqa oralig'ida
- [ ] Mashg'ulotni boshidan oxirigacha o'tkazish mumkin, triset, aylanish va dam tartibi to'g'ri
- [ ] "Har oyoqqa" mashqlar chap/o'ng alohida qadam bo'ladi
- [ ] Ekran bloklanib 2 daqiqadan keyin ochilsa ham dam taymeri to'g'ri vaqtni ko'rsatadi
- [ ] Sahifa yangilansa mashg'ulot shu joydan davom etadi
- [ ] Qaytarishlar saqlanadi va keyingi safar "O'tgan safar" sifatida ko'rinadi
- [ ] Progress grafiklari va tana vazni grafigi ishlaydi
- [ ] YouTube havolasi saqlanadi va ilova ichida ochiladi; havola yo'q bo'lsa qidiruv ochiladi
- [ ] Eksport → hammasini tozalash → import qilinganda ma'lumot to'liq qaytadi
- [ ] Samolyot rejimida ilova ochiladi va mashg'ulot to'liq o'tkaziladi
- [ ] 360px kenglikda hamma ekranlar to'g'ri ko'rinadi
- [ ] Build, lint va testlar xatosiz

---

## 15. Yakuniy hisobot

Oxirida qisqa yo'riqnoma yoz:
1. Lokal ishga tushirish buyruqlari.
2. GitHub'ga yuklash va Vercel'ga deploy qilish qadamlari.
3. Telefonga (Android Chrome va iPhone Safari) PWA sifatida o'rnatish.
4. Qabul qilish mezonlari natijasi, qabul qilgan qarorlaring va ma'lum cheklovlar.
