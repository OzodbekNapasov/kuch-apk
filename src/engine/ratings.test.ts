import { describe, expect, it } from "vitest";
import { dislikedIds, sortByRating, toggleRating } from "./ratings";

describe("mashq baholari", () => {
  it("toggleRating: qo'yish, almashtirish, olib tashlash", () => {
    expect(toggleRating(undefined, "like")).toBe("like");
    expect(toggleRating("dislike", "like")).toBe("like");
    expect(toggleRating("like", "like")).toBeNull();
  });

  it("sortByRating: yoqqanlar tepada, yoqmaganlar pastda, guruh ichida tartib saqlanadi", () => {
    const ids = ["a", "b", "c", "d", "e"];
    const sorted = sortByRating(ids, (x) => x, { b: "dislike", d: "like", e: "like" });
    expect(sorted).toEqual(["d", "e", "a", "c", "b"]);
  });

  it("dislikedIds: takrorsiz, faqat yoqmaganlar", () => {
    expect(dislikedIds(["a", "b", "a", "c"], { a: "dislike", b: "like" })).toEqual(["a"]);
  });
});
