import { describe, expect, it } from "vitest";
import {
  addDays,
  computeStreak,
  formatClock,
  mondayOf,
  nextWorkoutDay,
  tashkentToday,
  weekDates,
  weekdayOf,
} from "./date";

describe("Toshkent vaqti", () => {
  it("UTC 18:59 → hali o'sha kun, UTC 19:00 → ertasi (UTC+5)", () => {
    // 2026-10-25 yakshanba
    expect(tashkentToday(new Date("2026-10-25T18:59:00Z"))).toEqual({ date: "2026-10-25", weekday: 0 });
    expect(tashkentToday(new Date("2026-10-25T19:00:00Z"))).toEqual({ date: "2026-10-26", weekday: 1 });
  });

  it("brauzer vaqt zonasidan qat'i nazar", () => {
    // 2026-10-26 00:30 Toshkent = 2026-10-25 19:30 UTC
    const d = new Date(Date.UTC(2026, 9, 25, 19, 30));
    expect(tashkentToday(d).weekday).toBe(1);
  });
});

describe("sana yordamchilari", () => {
  it("addDays / weekday / monday", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(weekdayOf("2026-10-26")).toBe(1);
    expect(mondayOf("2026-10-25")).toBe("2026-10-19"); // yakshanba → oldingi dushanba
    expect(mondayOf("2026-10-26")).toBe("2026-10-26");
    expect(weekDates("2026-10-28")).toHaveLength(7);
    expect(weekDates("2026-10-28")[0]).toBe("2026-10-26");
  });

  it("keyingi mashg'ulot kuni", () => {
    expect(nextWorkoutDay("2026-10-25")).toEqual({ date: "2026-10-26", weekday: 1 }); // Ya → Du
    expect(nextWorkoutDay("2026-10-26")).toEqual({ date: "2026-10-28", weekday: 3 }); // Du → Ch
    expect(nextWorkoutDay("2026-10-29")).toEqual({ date: "2026-10-31", weekday: 6 }); // Pa → Sh
  });

  it("formatClock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(125)).toBe("2:05");
    expect(formatClock(3725)).toBe("1:02:05");
  });
});

describe("streak", () => {
  it("dam kunlari uzmaydi, bugun bajarilmagan bo'lsa ham uzilmaydi", () => {
    const done = [
      { date: "2026-10-19", weekday: 1 as const },
      { date: "2026-10-21", weekday: 3 as const },
      { date: "2026-10-22", weekday: 4 as const },
      { date: "2026-10-24", weekday: 6 as const },
    ];
    expect(computeStreak(done, "2026-10-25")).toBe(4);
    expect(computeStreak(done, "2026-10-26")).toBe(4); // dushanba, hali bajarilmagan
  });

  it("o'tkazib yuborilgan kun uzadi", () => {
    const done = [
      { date: "2026-10-19", weekday: 1 as const },
      { date: "2026-10-24", weekday: 6 as const },
    ];
    expect(computeStreak(done, "2026-10-25")).toBe(1);
  });

  it("surilgan kun ham hisoblanadi", () => {
    // Chorshanba mashg'uloti payshanba kuni bajarilgan
    const done = [
      { date: "2026-10-22", weekday: 3 as const },
      { date: "2026-10-22", weekday: 4 as const },
    ];
    expect(computeStreak(done, "2026-10-22")).toBe(2);
  });
});
