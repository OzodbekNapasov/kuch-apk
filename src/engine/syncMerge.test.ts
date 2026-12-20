import { describe, expect, it } from "vitest";
import { DEFAULT_PROGRAM } from "@/data/program";
import { DEFAULT_SETTINGS, type SessionLog } from "@/data/types";
import { makeBackup } from "@/lib/backup";
import { formatSyncCode, generateSyncCode, isSyncCode, normalizeSyncCode } from "@/lib/syncCode";
import { EMPTY_TOMBSTONES, mergeDocs, removedKeys, sameData, type SyncDoc } from "./syncMerge";

const session = (id: string, startedAt: number, endedAt = startedAt + 1): SessionLog => ({
  id,
  date: "2026-10-29",
  weekday: 4,
  startedAt,
  endedAt,
  completed: true,
  sets: [],
});

const doc = (over: Partial<SyncDoc["history"]>, updatedAt: number, settings = DEFAULT_SETTINGS): SyncDoc => ({
  ...makeBackup({
    settings,
    history: { sessions: [], bodyWeight: [], videoLinks: {}, ratings: {}, ...over },
    program: { program: DEFAULT_PROGRAM, customExercises: {} },
  }),
  updatedAt,
  tombstones: EMPTY_TOMBSTONES,
});

describe("sinxronlash: birlashtirish", () => {
  it("mashg'ulotlar ikkala qurilmadan birlashadi, tartib — boshlanish vaqti bo'yicha", () => {
    const phone = doc({ sessions: [session("a", 1), session("c", 3)] }, 100);
    const pc = doc({ sessions: [session("b", 2)] }, 200);
    expect(mergeDocs(phone, pc).history.sessions.map((s) => s.id)).toEqual(["a", "b", "c"]);
  });

  it("bir xil mashg'ulotdan — keyinroq tugatilgani", () => {
    const a = doc({ sessions: [session("x", 1, 5)] }, 300);
    const b = doc({ sessions: [{ ...session("x", 1, 9), note: "yangi" }] }, 100);
    expect(mergeDocs(a, b).history.sessions[0].note).toBe("yangi");
  });

  it("dastur va sozlamalar — oxirgi o'zgartirilgan qurilmaniki", () => {
    const old = doc({}, 100, { ...DEFAULT_SETTINGS, volume: 0.2 });
    const fresh = doc({}, 200, { ...DEFAULT_SETTINGS, volume: 0.9 });
    expect(mergeDocs(old, fresh).settings.volume).toBe(0.9);
    expect(mergeDocs(fresh, old).settings.volume).toBe(0.9);
    expect(mergeDocs(old, fresh).updatedAt).toBe(200);
  });

  it("o'chirilgan mashg'ulot va vazn boshqa qurilmadan qaytib kelmaydi", () => {
    const pc = { ...doc({}, 200), tombstones: { sessions: ["a"], weights: ["2026-10-01"] } };
    const phone = doc({ sessions: [session("a", 1), session("b", 2)], bodyWeight: [{ date: "2026-10-01", kg: 60 }] }, 100);
    const merged = mergeDocs(phone, pc);
    expect(merged.history.sessions.map((s) => s.id)).toEqual(["b"]);
    expect(merged.history.bodyWeight).toEqual([]);
    expect(merged.tombstones.sessions).toEqual(["a"]);
  });

  it("baholar kalit bo'yicha birlashadi, ziddiyatda — yangi hujjatniki", () => {
    const a = doc({ ratings: { pushup: "like", plank: "like" } }, 100);
    const b = doc({ ratings: { plank: "dislike" } }, 200);
    expect(mergeDocs(a, b).history.ratings).toEqual({ pushup: "like", plank: "dislike" });
  });

  it("o'chirilgan baho va video havolalar boshqa qurilmadan qaytib kelmaydi (qayta qo'shilsa tiklanadi)", () => {
    const older = doc({ ratings: { pushup: "like", plank: "like" }, videoLinks: { pushup: "https://youtu.be/dQw4w9WgXcQ" } }, 100);
    const deleted = {
      ...doc({ ratings: { plank: "like" }, videoLinks: {} }, 200),
      tombstones: { sessions: [], weights: [], ratings: ["pushup"], videoLinks: ["pushup"] },
    };
    const merged = mergeDocs(older, deleted);
    expect(merged.history.ratings).toEqual({ plank: "like" });
    expect(merged.history.videoLinks).toEqual({});
    expect(merged.tombstones.ratings).toEqual(["pushup"]);

    // Yangi qurilmada qayta baho qo'yilsa — tiklanadi
    const readded = doc({ ratings: { pushup: "dislike", plank: "like" } }, 300);
    const merged2 = mergeDocs(merged, readded);
    expect(merged2.history.ratings).toEqual({ pushup: "dislike", plank: "like" });
    expect(merged2.tombstones.ratings).toEqual([]);
  });

  it("sameData vaqt belgilariga qaramaydi; removedKeys o'chirilganlarni topadi", () => {
    const a = doc({ sessions: [session("a", 1)] }, 100);
    expect(sameData(a, { ...a, updatedAt: 999, exportedAt: "boshqa" })).toBe(true);
    expect(sameData(a, doc({}, 100))).toBe(false);
    expect(removedKeys(["a", "b", "c"], ["a", "c"])).toEqual(["b"]);
  });
});

describe("sinxronlash kodi", () => {
  it("32 belgi, base32; formatlash va kiritishni tozalash", () => {
    const code = generateSyncCode();
    expect(isSyncCode(code)).toBe(true);
    expect(generateSyncCode(new Uint8Array(20))).toBe("A".repeat(32));
    const shown = formatSyncCode(code);
    expect(shown.split("-")).toHaveLength(8);
    expect(normalizeSyncCode(shown.toLowerCase().replace(/-/g, " "))).toBe(code);
    expect(normalizeSyncCode("abcd-0018")).toBe("ABCDOOIB");
  });
});
