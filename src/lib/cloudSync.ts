"use client";

/**
 * Bulutli sinxronlash dvigateli (Vercel Function /api/sync + private Vercel Blob).
 * Birlashtirish mantig'i — src/engine/syncMerge.ts (sof, testlangan); bu yerda faqat tarmoq va store'lar bilan ish.
 *
 * Oqim: GET (bulutdagi hujjat + ETag) → mergeDocs(mahalliy, bulut) → o'zgargan bo'lsa store'larga qo'llash →
 * bulutdan farq qilsa PUT (ETag bilan; 412 — boshqa qurilma oraliqda yozgan, qayta urinish).
 */
import { EMPTY_TOMBSTONES, mergeDocs, removedKeys, sameData, type SyncDoc } from "@/engine/syncMerge";
import { makeBackup, parseBackup } from "@/lib/backup";
import { useHistory } from "@/store/history";
import { useProgram } from "@/store/program";
import { useSettings } from "@/store/settings";
import { useSync } from "@/store/sync";

// Xavfsiz limitlar: so'rovlar sonini keskin kamaytirib, Vercel kvotasini tejaydi.
const PUSH_DEBOUNCE_MS = 8000;
const VISIBLE_RESYNC_MS = 300_000; // 5 daqiqada bir martadan ko'p emas

let applying = false;
let inFlight: Promise<void> | null = null;
let rerun = false;
let pushTimer: number | undefined;

function localDoc(): SyncDoc {
  const { settings } = useSettings.getState();
  const h = useHistory.getState();
  const p = useProgram.getState();
  const s = useSync.getState();
  return {
    ...makeBackup({
      settings,
      history: { sessions: h.sessions, bodyWeight: h.bodyWeight, videoLinks: h.videoLinks, ratings: h.ratings },
      program: { program: p.program, customExercises: p.customExercises },
    }),
    updatedAt: s.localUpdatedAt,
    tombstones: s.tombstones,
  };
}

/** Bulutdan kelgan hujjatni tekshirib SyncDoc ga aylantiradi (buzilgan bo'lsa — xato). */
function toSyncDoc(raw: unknown): SyncDoc {
  const r = raw as Partial<SyncDoc>;
  const backup = parseBackup(JSON.stringify(raw));
  const t = r.tombstones;
  return {
    ...backup,
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : 0,
    tombstones: {
      sessions: Array.isArray(t?.sessions) ? t.sessions.filter((x) => typeof x === "string") : [],
      weights: Array.isArray(t?.weights) ? t.weights.filter((x) => typeof x === "string") : [],
      videoLinks: Array.isArray(t?.videoLinks) ? t.videoLinks.filter((x) => typeof x === "string") : [],
      ratings: Array.isArray(t?.ratings) ? t.ratings.filter((x) => typeof x === "string") : [],
    },
  };
}

function applyDoc(doc: SyncDoc) {
  applying = true;
  try {
    // Yon menyu holati — qurilmaga xos, bulutdan olinmaydi
    const { sidebarCollapsed } = useSettings.getState().settings;
    useSettings.setState({ settings: { ...doc.settings, sidebarCollapsed } });
    useHistory.getState().replaceAll(doc.history);
    useProgram.getState().replaceAll(doc.program);
    useSync.setState({ localUpdatedAt: doc.updatedAt, tombstones: doc.tombstones });
  } finally {
    applying = false;
  }
}

class SyncHttpError extends Error {}

async function call(code: string, method: "GET" | "PUT", body?: unknown) {
  const res = await fetch("/api/sync", {
    method,
    cache: "no-store",
    headers: { authorization: `Bearer ${code}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!(res.headers.get("content-type") ?? "").includes("application/json")) {
    // Lokal statik server (npm start) yoki noto'g'ri manzil — funksiya yo'q
    throw new SyncHttpError("Bulut serveri topilmadi (bu manzilda /api/sync yo'q).");
  }
  return { status: res.status, data: (await res.json()) as { doc?: unknown; etag?: string; error?: string } };
}

async function runSync() {
  const { code } = useSync.getState();
  if (!code) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    useSync.setState({ status: "offline", error: null });
    return;
  }
  useSync.setState({ status: "syncing", error: null });
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const got = await call(code, "GET");
      if (got.status === 401) throw new SyncHttpError("Sinxronlash kodi noto'g'ri.");
      if (got.status !== 200 && got.status !== 404) throw new SyncHttpError(`Server xatosi (${got.status}).`);
      const remote = got.status === 200 ? toSyncDoc(got.data.doc) : null;
      const local = localDoc();
      const merged = remote ? mergeDocs(local, remote) : { ...local, updatedAt: Math.max(0, local.updatedAt) };
      if (remote && !sameData(merged, local)) applyDoc(merged);
      if (remote && sameData(merged, remote)) {
        useSync.setState({ etag: got.data.etag ?? null });
      } else {
        const put = await call(code, "PUT", { doc: merged, etag: remote ? (got.data.etag ?? null) : null });
        if (put.status === 412) continue; // boshqa qurilma oraliqda yozgan — qayta birlashtiramiz
        if (put.status !== 200) throw new SyncHttpError(`Saqlab bo'lmadi (${put.status}).`);
        useSync.setState({ etag: put.data.etag ?? null });
      }
      useSync.setState({ status: "ok", lastSyncedAt: Date.now(), error: null });
      return;
    }
    throw new SyncHttpError("Boshqa qurilma bilan bir vaqtda yozilmoqda — birozdan keyin qayta urinadi.");
  } catch (e) {
    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    useSync.setState({
      status: offline ? "offline" : "error",
      error: offline ? null : e instanceof SyncHttpError ? e.message : "Tarmoq xatosi — keyinroq qayta urinadi.",
    });
  }
}

/** Hozir sinxronlash (bir vaqtda faqat bittasi; ketayotgan paytda chaqirilsa — tugagach yana bir marta). */
export function syncNow(): Promise<void> {
  if (inFlight) {
    rerun = true;
    return inFlight;
  }
  inFlight = runSync().finally(() => {
    inFlight = null;
    if (rerun) {
      rerun = false;
      void syncNow();
    }
  });
  return inFlight;
}

function schedulePush() {
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void syncNow(), PUSH_DEBOUNCE_MS);
}

function touch(immediate = false) {
  useSync.setState({ localUpdatedAt: Date.now() });
  if (useSync.getState().code) {
    if (immediate) {
      window.clearTimeout(pushTimer);
      void syncNow();
    } else {
      schedulePush();
    }
  }
}

/** Yangi kod bilan bulutli saqlashni yoqish: shu qurilmadagi ma'lumot asosiy bo'ladi. */
export function enableSync(code: string) {
  useSync.setState({ code, disabled: false, etag: null, localUpdatedAt: Date.now(), status: "idle", error: null });
  return syncNow();
}

/** Boshqa qurilmadagi kod bilan ulash: mashg'ulotlar birlashadi, dastur va sozlamalar — bulutdagi. */
export function joinSync(code: string) {
  useSync.setState({ code, disabled: false, etag: null, localUpdatedAt: -1, tombstones: EMPTY_TOMBSTONES, status: "idle", error: null });
  return syncNow();
}

/** Shu qurilmada o'chirish (bulutdagi va mahalliy ma'lumotlar qoladi). */
export function disableSync() {
  window.clearTimeout(pushTimer);
  useSync.setState({ code: null, disabled: true, etag: null, status: "off", error: null });
}

/**
 * Bulutga sinxronlamasdan (va tombstone yaratmasdan) mahalliy store'larni o'zgartirish —
 * masalan, "Hammasini tozalash" faqat shu qurilmani tozalaydi, bulutdagi nusxaga tegmaydi.
 */
export function runWithoutSync(fn: () => void) {
  applying = true;
  try {
    fn();
  } finally {
    applying = false;
  }
}

/** Store kuzatuvchilari va triggerlar; hidratsiyadan keyin bir marta chaqiriladi. Qaytaradi — to'xtatish funksiyasi. */
export function startCloudSync(): () => void {
  const unsubs = [
    useSettings.subscribe((s, prev) => {
      if (applying) return;
      // Yon menyu holati qurilmaga xos — uning o'zgarishi sinxronlanmaydi
      const strip = (x: typeof s.settings) => JSON.stringify({ ...x, sidebarCollapsed: false });
      if (strip(s.settings) !== strip(prev.settings)) touch();
    }),
    useHistory.subscribe((s, prev) => {
      if (applying) return;
      const goneS = removedKeys(
        prev.sessions.map((x) => x.id),
        s.sessions.map((x) => x.id),
      );
      const goneW = removedKeys(
        prev.bodyWeight.map((x) => x.date),
        s.bodyWeight.map((x) => x.date),
      );
      const goneV = removedKeys(Object.keys(prev.videoLinks), Object.keys(s.videoLinks));
      const goneR = removedKeys(Object.keys(prev.ratings), Object.keys(s.ratings));

      const curS = new Set(s.sessions.map((x) => x.id));
      const curW = new Set(s.bodyWeight.map((x) => x.date));
      const curV = new Set(Object.keys(s.videoLinks));
      const curR = new Set(Object.keys(s.ratings));
      const prevT = useSync.getState().tombstones;
      const nextT = {
        sessions: [...new Set([...prevT.sessions, ...goneS])].filter((k) => !curS.has(k)),
        weights: [...new Set([...prevT.weights, ...goneW])].filter((k) => !curW.has(k)),
        videoLinks: [...new Set([...(prevT.videoLinks ?? []), ...goneV])].filter((k) => !curV.has(k)),
        ratings: [...new Set([...(prevT.ratings ?? []), ...goneR])].filter((k) => !curR.has(k)),
      };
      if (JSON.stringify(nextT) !== JSON.stringify(prevT)) {
        useSync.setState({ tombstones: nextT });
      }
      // Yangi mashg'ulot saqlansa yoki o'chirilsa — zudlik bilan bulutga yoziladi
      const sessionChanged = prev.sessions.length !== s.sessions.length || prev.sessions !== s.sessions;
      touch(sessionChanged);
    }),
    useProgram.subscribe(() => {
      if (!applying) touch();
    }),
  ];
  const onOnline = () => void syncNow();
  const onVisible = () => {
    const { lastSyncedAt } = useSync.getState();
    if (document.visibilityState === "visible" && (!lastSyncedAt || Date.now() - lastSyncedAt > VISIBLE_RESYNC_MS)) void syncNow();
  };
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisible);
  if (useSync.getState().code) void syncNow();
  return () => {
    unsubs.forEach((u) => u());
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisible);
    window.clearTimeout(pushTimer);
  };
}
