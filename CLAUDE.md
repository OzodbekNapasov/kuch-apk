# Kuch — shaxsiy uy mashg'ulotlari PWA

@AGENTS.md

## Maqsad
Bir kishi uchun telefon va desktop'da ishlaydigan mashg'ulot ilovasi: 4 kunlik dastur (Du/Ch/Pa/Sh). **Mashqlarni foydalanuvchi beradi** (hujjat ko'rinishida): hozir Dushanba (Push) tayyor, qolganlari bo'sh (2×6 kg gantel + rezina),
taymerli pleer, tarix/progress, tana vazni. Login yo'q, interfeys o'zbek tilida (lotin).
Backend — faqat ixtiyoriy bulutli sinxronlash: `api/sync.ts` (Vercel Function) + private Vercel Blob (`kuch-data`, fra1).
To'liq spetsifikatsiya: `mashq-platformasi-prompt.md`.

## Texnologiyalar
Next.js 16 (App Router, `output: "export"` — to'liq statik), TypeScript strict, Tailwind v4, Zustand (`persist` → localStorage),
Recharts, lucide-react, Vitest. PWA: qo'lda yozilgan service worker (`scripts/generate-sw.mjs` build paytida yaratadi).
InsForge/Supabase **ishlatilmaydi**. `package.json` — `"type": "module"` (Vercel funksiyasi ESM; `api/` dan importlar `.js` kengaytma bilan).
Vercel: loyiha `kuch`, `vercel.json` — `out/` statik sayt (`framework: null`, `cleanUrls`) + `api/` funksiyalari.

## Buyruqlar
- `npm run dev` — dev server (SW o'chiq)
- `npm run build` — `next build` + `scripts/fix-segment-files.mjs` (Next 16 Windows xatosi: segment-prefetch fayllari
  `__next.x/__PAGE__.txt` papka bo'lib yoziladi → `__next.x.__PAGE__.txt` ga ko'chiriladi; Linux'da hech narsa qilmaydi)
  + `out/sw.js` generatsiyasi
- `npm start` — `out/` ni http://localhost:3000 da xizmat qiladi (offline/SW tekshiruvi uchun)
- `npm run lint`, `npm test`, `npm run typecheck`
- `npm run images` — free-exercise-db dan rasmlarni qayta yuklash; `npm run icons` — PWA ikonkalari

## Tuzilma
- `src/data/` — tiplar (`types.ts`), mashqlar kutubxonasi (`exercises.ts`), dastur (`program.ts`),
  stick-figure pozalari (`poses.ts`), rasm manifesti (`imageManifest.json`, skript yaratadi), demo videolar (`videos.ts`)
- `src/engine/` — **sof funksiyalar** + testlar (dvigatel `testFixtures.ts` dagi soxta mashqlar bilan, haqiqiy dastur — alohida testlar): `buildSession`, `estimateDuration`, `player` (reducer), `progression`, `stats`, `ratings` (like/dislike — `history` store'da), `signals` (taymer tugash signali turi; ovozlar — `lib/audio.ts`)
- `src/lib/` — sana (Asia/Tashkent), YouTube parser, audio, haptics, wakeLock, backup, format
- `src/store/` — Zustand: `settings`, `history`, `program`, `activeSession`, `sync` (+ `hydration.ts`)
- Bulutli sinxronlash: `src/lib/syncServer.ts` (server mantiqi, testlangan) ← `api/sync.ts` (Blob'ga ulaydi);
  `src/engine/syncMerge.ts` (birlashtirish, sof) ← `src/lib/cloudSync.ts` (tarmoq, store kuzatuvi) ← `CloudSyncCard` (Sozlamalar).
  Himoya — 32 belgili sinxronlash kodi (server faqat SHA-256 xeshini fayl yo'li sifatida ishlatadi); yozish ETag bilan shartli.
  SW `/api/` ni keshlamaydi. Lokal `npm start` da `/api` yo'q — karta "server topilmadi" deydi (bu normal).
- `src/components/` — UI; `workout/` — pleer ekranlari; `progress/` — grafiklar; `program/` — mashq tanlash
- `scripts/` — rasm yuklash, ikonka, SW generatori, lokal statik server

## Kod qoidalari
- Mantiq `src/engine/` da sof funksiya bo'lib yoziladi va Vitest bilan qoplanadi; UI faqat chaqiradi.
- Taymerlar `Date.now()` asosida (hech qachon soniyalarni sanash yo'q). Pleer holati faqat `playerReducer` orqali o'zgaradi.
- Store'lar `skipHydration: true` — `useHydrated()` true bo'lmaguncha localStorage'ga bog'liq UI skeleton ko'rsatadi.
- Barcha matnlar o'zbekcha (lotin); JSX'da apostrof `&apos;`.
- Ranglar faqat CSS tokenlari orqali (`globals.css`: `bg-surface`, `text-muted`, `bg-accent`, `--chart` ...).
- Mashg'ulot ekrani: taymer ≥72px, tugmalar ≥56px; 360px kenglikda gorizontal scroll bo'lmasin.
- Desktop: `lg:` (yon menyu `BottomNav.tsx`, `Page` → `lg:pl-64`). Telefon yotiq holati uchun ixchamlashtirish — `short:`, past bo'yli portret telefon — `lowh:` varianti (`globals.css`), `landscape:` faqat ikki ustunli joylashuv uchun.
- `.safe-top` / `.safe-bottom` va `.glass-*` klasslari qatlamsiz CSS — Tailwind'ning `pt-*`/`pb-*`/`bg-*` klasslarini bosib ketadi.
  O'z padding'i bor elementda `pt-[calc(1.5rem+env(safe-area-inset-top))]` kabi yozing.
- Offline rasmlar: `scripts/fetch-exercise-images.mjs` dagi `IMAGE_MAP` (har mos kelish ko'zdan kechiriladi; manba o'zgarsa
  `npm run images` qayta yuklaydi). Mos rasm yo'q mashq — `poses.ts` da stick figure. `npm start` fayllarni RAM'da keshlaydi:
  build'dan keyin serverni qayta ishga tushiring.
- Saqlangan store tuzilmasi o'zgarsa — `version` oshirilib `migrate` yoziladi.
- YouTube video ID'larini o'ylab topmang — faqat foydalanuvchi saqlagan havolalar, qidiruv yoki `src/data/videos.ts`
  (qidiruvda topilgan, oEmbed bilan tekshirilgan, kadrlari ko'rilgan qisqa demo videolar; yangi mashq ham shu tartibda qo'shiladi).
- Mashq ko'rinishi (`ExerciseAnimation`): internet bo'lsa — ovozsiz takrorlanadigan video (mashg'ulot ekranida avtomatik,
  ro'yxatlarda muqova → bosilganda); offline — rasm kadrlari / stick figure.
- Har o'zgarishdan keyin: `npm run build && npm run lint && npm test`.
