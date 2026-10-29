import { describe, expect, it } from "vitest";
import { embedUrl, loopEmbedUrl, parseTimestamp, parseYouTubeUrl, parseYTMessage, searchUrl, ytCommand, ytListening } from "./youtube";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeUrl", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, { id: ID }],
    [`https://youtube.com/watch?feature=share&v=${ID}`, { id: ID }],
    [`https://m.youtube.com/watch?v=${ID}`, { id: ID }],
    [`https://youtu.be/${ID}`, { id: ID }],
    [`https://youtu.be/${ID}?si=abcDEF123`, { id: ID }],
    [`https://www.youtube.com/shorts/${ID}`, { id: ID }],
    [`https://youtube.com/shorts/${ID}?feature=share`, { id: ID }],
    [`https://www.youtube.com/embed/${ID}`, { id: ID }],
    [`youtube.com/watch?v=${ID}`, { id: ID }],
    [`https://www.youtube.com/watch?v=${ID}&t=90`, { id: ID, start: 90 }],
    [`https://www.youtube.com/watch?v=${ID}&t=90s`, { id: ID, start: 90 }],
    [`https://www.youtube.com/watch?v=${ID}&t=1m30s`, { id: ID, start: 90 }],
    [`https://youtu.be/${ID}?t=125`, { id: ID, start: 125 }],
    [`https://m.youtube.com/watch?v=${ID}&t=1h0m5s`, { id: ID, start: 3605 }],
    [`https://www.youtube.com/watch?v=${ID}#t=45`, { id: ID, start: 45 }],
  ])("%s", (url, expected) => {
    expect(parseYouTubeUrl(url)).toEqual(expected);
  });

  it.each(["", "salom", "https://vimeo.com/12345", "https://www.youtube.com/watch?v=short", "https://youtube.com/"])(
    "noto'g'ri: %s",
    (url) => {
      expect(parseYouTubeUrl(url)).toBeNull();
    },
  );
});

describe("yordamchilar", () => {
  it("parseTimestamp", () => {
    expect(parseTimestamp("01:30")).toBe(90);
    expect(parseTimestamp("1:00:00")).toBe(3600);
    expect(parseTimestamp("abc")).toBeUndefined();
    expect(parseTimestamp(null)).toBeUndefined();
  });

  it("embedUrl nocookie va start", () => {
    const u = embedUrl({ id: ID, start: 90 });
    expect(u.startsWith(`https://www.youtube-nocookie.com/embed/${ID}?`)).toBe(true);
    expect(u).toContain("start=90");
    expect(embedUrl({ id: ID })).not.toContain("start=");
  });

  it("loopEmbedUrl: ovozsiz, avtomatik, cheksiz takror (playlist = o'zi)", () => {
    const q = new URL(loopEmbedUrl({ id: ID })).searchParams;
    expect(q.get("autoplay")).toBe("1");
    expect(q.get("mute")).toBe("1");
    expect(q.get("loop")).toBe("1");
    expect(q.get("playlist")).toBe(ID);
    expect(q.get("controls")).toBe("0");
    expect(q.get("playsinline")).toBe("1");
    expect(q.get("enablejsapi")).toBe("1"); // teginishda playVideo buyrug'i uchun
  });

  it("parseYTMessage: holat va vaqt, begona xabarlar — null", () => {
    expect(parseYTMessage(JSON.stringify({ event: "infoDelivery", info: { playerState: 1, currentTime: 4.2 } }))).toEqual({
      event: "infoDelivery",
      state: 1,
      time: 4.2,
    });
    expect(parseYTMessage(JSON.stringify({ event: "onReady", info: null }))).toEqual({ event: "onReady" });
    expect(parseYTMessage("salom")).toBeNull();
    expect(parseYTMessage({ event: "x" })).toBeNull();
    expect(parseYTMessage(JSON.stringify({ foo: 1 }))).toBeNull();
  });

  it("ytCommand / ytListening", () => {
    expect(JSON.parse(ytCommand("seekTo", [0, true]))).toMatchObject({ event: "command", func: "seekTo", args: [0, true] });
    expect(JSON.parse(ytListening())).toMatchObject({ event: "listening" });
  });

  it("searchUrl", () => {
    expect(searchUrl("Goblet Squat")).toBe("https://www.youtube.com/results?search_query=Goblet%20Squat%20proper%20form");
  });
});
