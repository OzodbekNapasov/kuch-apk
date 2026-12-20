import { describe, expect, it } from "vitest";
import { handleSync as handleApiSync, MAX_DOC_BYTES } from "../../api/sync";
import { handleSync, syncPath, type SyncStorage } from "./syncServer";

const CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function memory(): SyncStorage & { files: Map<string, { body: string; etag: string }> } {
  const files = new Map<string, { body: string; etag: string }>();
  let n = 0;
  return {
    files,
    async read(path) {
      return files.get(path) ?? null;
    },
    async write(path, body, ifMatch) {
      const cur = files.get(path);
      if (ifMatch ? cur?.etag !== ifMatch : cur) return "conflict";
      const etag = `e${++n}`;
      files.set(path, { body, etag });
      return { etag };
    },
  };
}

const req = (method: string, body?: unknown, code = CODE) =>
  new Request("https://x/api/sync", {
    method,
    headers: { authorization: `Bearer ${code}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe("sinxronlash serveri", () => {
  it("noto'g'ri kod — 401", async () => {
    expect((await handleSync(req("GET", undefined, "qisqa"), memory())).status).toBe(401);
  });

  it("hali yo'q — 404; yaratish → o'qish (ETag bilan)", async () => {
    const s = memory();
    expect((await handleSync(req("GET"), s)).status).toBe(404);
    const put = await handleSync(req("PUT", { doc: { app: "kuch", v: 1 }, etag: null }), s);
    expect(put.status).toBe(200);
    const { etag } = await put.json();
    const got = await handleSync(req("GET"), s);
    expect(await got.json()).toEqual({ doc: { app: "kuch", v: 1 }, etag });
  });

  it("eskirgan ETag bilan yozish — 412 (boshqa qurilma oraliqda yozgan)", async () => {
    const s = memory();
    const first = await (await handleSync(req("PUT", { doc: { app: "kuch" }, etag: null }), s)).json();
    await handleSync(req("PUT", { doc: { app: "kuch", v: 2 }, etag: first.etag }), s);
    const stale = await handleSync(req("PUT", { doc: { app: "kuch", v: 3 }, etag: first.etag }), s);
    expect(stale.status).toBe(412);
    // ETag'siz yaratish ham — fayl bor bo'lsa ziddiyat
    expect((await handleSync(req("PUT", { doc: { app: "kuch" }, etag: null }), s)).status).toBe(412);
  });

  it("o'qishda kuchsiz ETag (W/\"…\") qaytsa ham keyingi yozish o'tadi", async () => {
    const s = memory();
    const read = s.read.bind(s);
    // Vercel Blob o'qishda W/ prefiksli ETag beradi, yozish esa kuchlisini kutadi
    s.read = async (p) => {
      const f = await read(p);
      return f && { ...f, etag: `W/${f.etag}` };
    };
    await handleSync(req("PUT", { doc: { app: "kuch", v: 1 }, etag: null }), s);
    const { etag } = await (await handleSync(req("GET"), s)).json();
    expect(etag.startsWith("W/")).toBe(false);
    expect((await handleSync(req("PUT", { doc: { app: "kuch", v: 2 }, etag }), s)).status).toBe(200);
    expect((await handleSync(req("PUT", { doc: { app: "kuch", v: 3 }, etag: `W/${etag}` }), s)).status).toBe(412);
  });

  it("begona hujjat — 400; kodning o'zi saqlagichda yo'q", async () => {
    const s = memory();
    expect((await handleSync(req("PUT", { doc: { app: "boshqa" } }), s)).status).toBe(400);
    await handleSync(req("PUT", { doc: { app: "kuch" }, etag: null }), s);
    const [path] = [...s.files.keys()];
    expect(path).toBe(await syncPath(CODE));
    expect(path).not.toContain(CODE);
  });

  it("api/sync: obyekt body hajmini cheklaydi va buzilgan JSON'da 500 qaytaradi", async () => {
    const s = memory();
    const huge = {
      method: "PUT",
      headers: { authorization: `Bearer ${CODE}` },
      body: { doc: { app: "kuch", pad: "x".repeat(MAX_DOC_BYTES + 10) }, etag: null },
    };
    expect((await handleApiSync(huge, s)).status).toBe(413);

    const p = await syncPath(CODE);
    s.files.set(p, { body: "{not-json", etag: "e1" });
    const bad = await handleApiSync({ method: "GET", headers: { authorization: `Bearer ${CODE}` } }, s);
    expect(bad.status).toBe(500);
    expect(await bad.json()).toEqual({ error: "corrupt_doc" });
  });
});
