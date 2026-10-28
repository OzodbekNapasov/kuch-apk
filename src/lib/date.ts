import { WEEKDAYS, type Weekday } from "@/data/types";

export const TZ = "Asia/Tashkent";

/** JS konventsiyasi: 0 = Yakshanba, 1 = Dushanba ... 6 = Shanba */
export const DAY_NAMES = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
export const DAY_SHORT = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
export const MONTH_NAMES = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];

const WD_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Berilgan vaqt Toshkentda qaysi sana va hafta kuni ekanini qaytaradi. */
export function tashkentToday(now: Date = new Date()): { date: string; weekday: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, weekday: WD_INDEX[get("weekday")] };
}

const toUTC = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUTC = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDays(date: string, n: number): string {
  return fromUTC(toUTC(date) + n * 86400000);
}

export function weekdayOf(date: string): number {
  return new Date(toUTC(date)).getUTCDay();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86400000);
}

/** Sana joylashgan haftaning dushanbasi. */
export function mondayOf(date: string): string {
  const wd = weekdayOf(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}

/** Dushanbadan yakshanbagacha 7 sana. */
export function weekDates(date: string): string[] {
  const mon = mondayOf(date);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export function isWorkoutWeekday(wd: number): wd is Weekday {
  return (WEEKDAYS as number[]).includes(wd);
}

/** Bugundan keyingi (bugunni hisobga olmagan) birinchi mashg'ulot kuni. */
export function nextWorkoutDay(fromDate: string): { date: string; weekday: Weekday } {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(fromDate, i);
    const wd = weekdayOf(d);
    if (isWorkoutWeekday(wd)) return { date: d, weekday: wd };
  }
  throw new Error("unreachable");
}

/** "25 Oktabr" */
export function formatDate(date: string, withYear = false): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}${withYear ? ` ${y}` : ""}`;
}

/** 3725 → "1:02:05", 125 → "2:05" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

/**
 * Streak: ketma-ket bajarilgan rejadagi mashg'ulot kunlari soni.
 * Rejadagi kun (Du/Ch/Pa/Sh) o'sha haftada shu kunning mashg'uloti bajarilgan bo'lsa hisoblanadi
 * (kunni surib bajarish ham sanaladi). Bugun hali bajarilmagan bo'lsa streak uzilmaydi.
 */
export function computeStreak(done: { date: string; weekday: Weekday }[], today: string): number {
  const doneKeys = new Set(done.map((s) => `${mondayOf(s.date)}#${s.weekday}`));
  let streak = 0;
  let d = today;
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    const wd = weekdayOf(d);
    if (!isWorkoutWeekday(wd)) continue;
    const ok = doneKeys.has(`${mondayOf(d)}#${wd}`);
    if (ok) streak++;
    else if (d === today) continue;
    else break;
  }
  return streak;
}
