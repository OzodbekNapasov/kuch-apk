# Kuch — shaxsiy uy mashg'ulotlari (PWA)

Telefon va kompyuterda ishlaydigan shaxsiy ilova: Du/Ch/Pa/Sh — har kuni 2 ta triset (har birida kunning 3 muskulidan bittadan mashq, isinishsiz) + cho'zilish, taymerli pleer, tarix, progress grafiklari,
tana vazni, dastur tahrirlovchisi. Backend yo'q — hamma narsa telefon brauzerida (localStorage) saqlanadi va internetsiz ishlaydi.

## 1. Lokal ishga tushirish

```bash
npm install
npm run dev          # ishlab chiqish: http://localhost:3000 (service worker o'chiq)
npm run build        # statik build (out/) + out/sw.js
npm start            # out/ ni http://localhost:3000 da ochadi (offline/PWA tekshiruvi)
npm test             # Vitest (77 ta test)
npm run lint
```

Qo'shimcha: `npm run images` — mashq rasmlarini free-exercise-db dan qayta yuklaydi, `npm run icons` — PWA ikonkalarini qayta yaratadi.

## 2. GitHub'ga yuklash va Vercel'ga deploy

```bash
git add -A
git commit -m "Kuch: birinchi versiya"
git branch -M main
git remote add origin https://github.com/<foydalanuvchi>/kuch.git
git push -u origin main
```

Keyin vercel.com → **Add New… → Project** → GitHub reposini tanlang → **Deploy**. `vercel.json` hamma narsani o'zi sozlaydi
(build: `npm run build`, chiqish: `out`, `sw.js` keshlanmaydi). Muhit o'zgaruvchilari kerak emas.
CLI orqali: `npx vercel --prod`.

## 3. Telefonga o'rnatish (PWA va Android APK)

**Android APK (Capacitor 8 — to'liq offline, 41 ta video ichida):**
- **GitHub Actions orqali (kompyuterga Android Studio o'rnatmasdan):** Loyihani GitHub'ga push qiling → **Actions → Build Android APK → Run workflow** → `Kuch-android-apk` artefaktidan tayyor `.apk` faylni yuklab oling.
- **Lokal yig'ish (JDK 21 + Android SDK o'rnatilgan bo'lsa):**
  ```bash
  npm run android:sync
  cd android && ./gradlew assembleDebug
  # Tayyor APK: android/app/build/outputs/apk/debug/app-debug.apk
  ```

**Android (Chrome PWA):** saytni oching → ⋮ menyu → **"Ilovani o'rnatish"** (yoki "Bosh ekranga qo'shish") → O'rnatish.
Birinchi ochilishdan keyin bir necha soniya kuting — barcha fayllar (≈5,7 MB) keshlanadi, keyin samolyot rejimida ham ochiladi.

**iPhone (Safari):** saytni Safari'da oching → **Ulashish** (kvadrat + strelka) → **"Bosh ekranga"** → Qo'shish.
Bosh ekrandagi ikonkadan oching. Ovoz uchun mashg'ulotni "Boshlash" tugmasi bilan boshlang (iOS audio'ni faqat tegishdan keyin yoqadi).

## 4. Qabul qilish mezonlari

| Mezon | Natija | Qanday tekshirildi |
|---|---|---|
| Bugungi kun Toshkent vaqti bo'yicha | ✅ | `Intl` + `Asia/Tashkent`; test: UTC 18:59/19:00 chegarasi (`date.test.ts`) |
| Davomiylik | ✅ | Dushanba ~87 daqiqa (hujjatdagi reja 90); qolgan kunlar hali kiritilmagan |
| Boshidan oxirigacha o'tkazish, triset/aylanish/dam tartibi | ✅ | Testlar + brauzerda Shanba to'liq o'tkazildi (41 set) |
| "Har oyoqqa" — chap/o'ng alohida qadam | ✅ | Test + pleerda "Chap oyoq / O'ng oyoq" |
| Ekran 2 daqiqa bloklansa ham dam taymeri to'g'ri | ✅ | `Date.now()` asosida; test + brauzerda soat 60/120 s ga surildi: 90→30 s, keyin avtomatik keyingi aylanish |
| Sahifa yangilansa shu joydan davom | ✅ | "Mashg'ulotni davom ettirasizmi?" → aynan shu qadam |
| Qaytarishlar saqlanadi, "O'tgan safar" ko'rinadi | ✅ | Test (`lastResult`) + kun kartochkasi/pleer |
| Progress va tana vazni grafiklari | ✅ | Brauzerda 8 haftalik sinov ma'lumotlari bilan |
| YouTube havolasi ilova ichida, yo'q bo'lsa qidiruv | ✅ | `youtube-nocookie.com/embed/...&start=30`; parser 15 format bo'yicha testlangan |
| Eksport → tozalash → import | ✅ | Brauzerda: 32 sessiya, 8 vazn, video havola, sozlama to'liq qaytdi; round-trip test |
| Samolyot rejimida ochiladi va mashg'ulot o'tadi | ✅* | Server o'chirilib sinaldi: sahifalar, rasmlar, yangi mashg'ulot va qayta yuklash keshdan ishladi |
| 360px telefon, yotiq telefon va desktop | ✅ | 9 ta sahifa 360×780, 780×360 va 1366×800 da avtomatik tekshirildi; pleerning barcha qadamlari 360×640 va 780×360 ga sig'adi |
| Build, lint, test | ✅ | `npm run build && npm run lint && npm test` — xatosiz |

\* Haqiqiy telefonda samolyot rejimini o'zingiz sinab ko'ring (birinchi ochilishdan keyin bir oz kuting).

## 5. Mashqlar

Dastur foydalanuvchi bergan hujjatlardan kiritiladi. Hozir tayyor: **Dushanba** (`Dushanba_Push_Mashgulot_Dasturi.docx`),
qolgan kunlar bo'sh ("Mashqlar hali kiritilmagan", "Boshlash" o'chiq).

**Dushanba — Push (ko'krak + yelka + triceps), taxminan 87 daqiqa (reja: 90):**

| Blok | Mashqlar | Tuzilma |
|---|---|---|
| Qizish | joyida yurish/sakrash 2 daq · yelka aylantirish 2 daq · yengil otjimaniya 3 daq · rezina bilan yelka 3 daq | vaqt bo'yicha |
| Ko'krak — asosiy | gantel pol pressi 4×25 · otjimaniya 4×20 · pol ustida fly 4×25 | oddiy setlar, dam 90 s |
| Yelka triset | yelka press 15 · yonga ko'tarish 20 · face pull 20 | 4 aylana, dam 90 s |
| Triceps triset | bosh ortidan yozish 10 (har qo'lga) · rezina pushdown 12–20 · tor otjimaniya 12 | 4 aylana, dam 90 s |
| Ko'krak — yakuniy | rezina ko'krak pressi 20 · sekin tushish bilan otjimaniya 12 (tempo 4-0-1) · gantel pol pressi 15 | 2 aylana, dam 120 s |

Hujjatdagi eslatmalar blok sahifasida va dam paytida ko'rsatiladi.

**Animatsiyalar** (rasmlar — [free-exercise-db](https://github.com/yuhonas/free-exercise-db), Unlicense, `public/exercises/` ga yuklangan):

| Mashq | Manba | Izoh |
|---|---|---|
| Gantel pol pressi, otjimaniya, yelka press, yonga ko'tarish, bosh ortidan yozish (bir qo'l), tor otjimaniya, yelka aylantirish, rezina pull-apart | Rasm | Aniq |
| Pol ustida fly | Rasm | O'xshash — skameykada |
| Yengil otjimaniya (qizish) | Rasm | O'xshash — devor o'rniga skameyka |
| Sekin tushish bilan otjimaniya | Rasm | Oddiy otjimaniya rasmi; tempo ekranda yoziladi |
| Joyida yurish, face pull, rezina pushdown, rezina ko'krak pressi | SVG | Rasmda trenajyor yoki mos rasm yo'q |

Mashq qo'shish joylari: `src/data/exercises.ts` (kutubxona), `src/data/program.ts` (kunlar → bloklar),
`scripts/fetch-exercise-images.mjs` (rasm moslik jadvali) yoki `src/data/poses.ts` (SVG figura).

## 6. Qabul qilingan qarorlar

- **Statik eksport** (`output: "export"`) va **qo'lda yozilgan service worker**: next-pwa/Serwist Next 16 + Turbopack bilan mo'rt;
  build'dan keyin skript `out/` dagi hamma faylni precache ro'yxatiga yozadi → kafolatlangan offline.
- **Pleer — sof reducer** (`src/engine/player.ts`): taymerlar `Date.now()` bo'yicha; telefon bloklangan paytda tugagan bir nechta
  taymerli qadam zanjir bo'ylab aniq vaqt bilan o'tadi. Ilova 10 daqiqadan ko'p yopiq tursa, qayta ochilganda joriy qadam boshidan boshlanadi.
- **Tuzilma**: kunlar → bloklar (qizish, triset, oddiy setlar, cho'zilish); blokda `restSeconds` (dam) va `note` (eslatma). Qizishdan keyin blok dami emas, 10 s o'tish.
- **Vaqtli mashqlardan oldin 3-2-1** faqat oldida dam/o'tish bo'lmaganda (masalan, cho'zilishda ikkinchi tomonga o'tish).
- **Oddiy setlar**: avval 1-mashqning barcha setlari, keyin 2-mashqniki; blokda `restSeconds` bilan dam belgilanadi.
- **Vaqtli mashq maqsadi**: o'tgan safargi natija (diapazonga qisilgan), birinchi marta — minimum. Taxminiy vaqtda diapazon o'rtasi.
- **Shaxsiy rekord** — faqat oldingi eng yaxshi natijadan oshganda (birinchi marta bajarilgan mashq rekord sanalmaydi).
- **"Vazn o'smayapti"**: oxirgi 4 haftada haftalik o'rtacha vazn 3 hafta davomida boshlang'ich haftadan 0,2 kg dan ko'p oshmasa.
- **Streak**: ketma-ket bajarilgan rejadagi kunlar; kun surilsa ham (o'sha haftada) hisoblanadi, dam kunlari uzmaydi.
- Asosiy rang — energik yashil; grafik rangi (`#16a34a`) ikkala mavzu uchun rang validatoridan o'tkazildi.
- InsForge (global `AGENTS.md` dagi) ishlatilmadi — spetsifikatsiya backend'siz ishlashni talab qiladi.

- **Desktop**: katta ekranda (≥1024px) chap yon menyu va 2–3 ustunli sahifalar; pleer ikki ustunli. Telefon yotiq holatidagi ixchamlashtirish faqat past ekranlarda (`short` varianti) ishlaydi.
- Eski tuzilmadagi saqlangan dastur avtomatik yangi standart dasturga almashtiriladi (o'z mashqlaringiz saqlanadi); eski nusxa fayllari import qilinganda isinish bloklari tashlab yuboriladi.

## 7. Ma'lum cheklovlar

- iOS'da ekran bloklanganda JS to'xtaydi: taymer qaytganda to'g'ri ko'rsatadi, lekin bloklangan paytda signal chalinmaydi.
- `speechSynthesis` uchun o'zbek ovozi ko'p qurilmalarda yo'q — bunday holda ovozli e'lon o'chiq turadi.
- Ma'lumotlar faqat shu brauzerda; Safari uzoq ishlatilmagan sayt ma'lumotini o'chirishi mumkin — vaqti-vaqti bilan **Eksport** qiling.
- YouTube videolari internet talab qiladi (offline'da "Video uchun internet kerak" chiqadi).
- Rasmlarning bir qismi o'xshash variant (yuqoridagi jadval); SVG figuralar sxematik.
