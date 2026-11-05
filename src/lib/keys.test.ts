import { describe, expect, it } from "vitest";
import { spaceAction } from "./keys";

const base = { key: " ", repeat: false, editable: false, dialogOpen: false };

describe("Probel bilan setni tasdiqlash", () => {
  it("oddiy bosish — tasdiqlash", () => {
    expect(spaceAction(base)).toBe("confirm");
  });

  it("bosib turilsa — faqat bir marta (qolganlari yutiladi)", () => {
    expect(spaceAction({ ...base, repeat: true })).toBe("swallow");
  });

  it("yozuv maydonida, ochiq oynada va boshqa tugmalarda — brauzerga qoldiriladi", () => {
    expect(spaceAction({ ...base, editable: true })).toBe("pass");
    expect(spaceAction({ ...base, dialogOpen: true })).toBe("pass");
    expect(spaceAction({ ...base, key: "Enter" })).toBe("pass");
  });
});
