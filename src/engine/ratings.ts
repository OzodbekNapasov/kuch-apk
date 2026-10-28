/** Foydalanuvchining mashqqa bahosi: yoqdi / yoqmadi (baho yo'q — kalit yo'q). */
export type Rating = "like" | "dislike";
export type Ratings = Record<string, Rating>;

/** Tugma bosildi: shu baho turgan bo'lsa — olib tashlanadi, aks holda qo'yiladi. */
export function toggleRating(current: Rating | undefined, pressed: Rating): Rating | null {
  return current === pressed ? null : pressed;
}

const ORDER: Record<Rating | "none", number> = { like: 0, none: 1, dislike: 2 };

/** Ro'yxat tartibi: yoqqanlar tepada, baho yo'qlar o'rtada, yoqmaganlar pastda (har guruh ichida asl tartib). */
export function sortByRating<T>(items: T[], idOf: (x: T) => string, ratings: Ratings): T[] {
  return items
    .map((x, i) => ({ x, i, r: ORDER[ratings[idOf(x)] ?? "none"] }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((e) => e.x);
}

/** Dasturdagi yoqmagan mashqlar (almashtirish uchun eslatma). */
export function dislikedIds(ids: string[], ratings: Ratings): string[] {
  return [...new Set(ids)].filter((id) => ratings[id] === "dislike");
}
