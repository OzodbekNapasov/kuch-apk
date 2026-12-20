"use client";

import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toggleRating, type Rating } from "@/engine/ratings";
import { useHistory } from "@/store/history";

/**
 * Mashqqa baho: yoqdi / yoqmadi. Qayta bosilsa baho olib tashlanadi.
 * Baholar Dastur sahifasida (yoqmaganlarni almashtirish) va mashq tanlashda (yoqqanlar tepada) ishlatiladi.
 */
export function RatingButtons({ exerciseId, name, compact }: { exerciseId: string; name: string; compact?: boolean }) {
  const rating = useHistory((s) => s.ratings[exerciseId]);
  const setRating = useHistory((s) => s.setRating);
  const press = (r: Rating) => setRating(exerciseId, toggleRating(rating, r));
  const base = `ios-press flex items-center justify-center gap-2 font-semibold transition-colors ${
    compact ? "h-9 w-9 rounded-full" : "min-h-11 flex-1 rounded-full px-3 text-[15px]"
  }`;
  return (
    <div className={`flex gap-2 ${compact ? "" : "w-full"}`} role="group" aria-label={`${name}: baho`}>
      <button
        type="button"
        aria-pressed={rating === "like"}
        aria-label={compact ? "Yoqdi" : undefined}
        onClick={() => press("like")}
        className={`${base} ${
          rating === "like"
            ? "bg-[#30d158]/20 text-[#30d158]"
            : "bg-[#2c2c2e] text-muted hover:bg-[#3a3a3c] hover:text-text"
        }`}
      >
        <ThumbsUp aria-hidden size={compact ? 16 : 18} fill={rating === "like" ? "currentColor" : "none"} />
        {!compact && "Yoqdi"}
      </button>
      <button
        type="button"
        aria-pressed={rating === "dislike"}
        aria-label={compact ? "Yoqmadi" : undefined}
        onClick={() => press("dislike")}
        className={`${base} ${
          rating === "dislike"
            ? "bg-[#ff453a]/20 text-[#ff453a]"
            : "bg-[#2c2c2e] text-muted hover:bg-[#3a3a3c] hover:text-text"
        }`}
      >
        <ThumbsDown aria-hidden size={compact ? 16 : 18} fill={rating === "dislike" ? "currentColor" : "none"} />
        {!compact && "Yoqmadi"}
      </button>
    </div>
  );
}

/** Kichik belgi (ro'yxatlar uchun): baho bo'lsa ko'rsatiladi. */
export function RatingBadge({ exerciseId }: { exerciseId: string }) {
  const rating = useHistory((s) => s.ratings[exerciseId]);
  if (!rating) return null;
  return rating === "like" ? (
    <ThumbsUp aria-label="Yoqqan" size={15} className="shrink-0 text-[#30d158]" fill="currentColor" />
  ) : (
    <ThumbsDown aria-label="Yoqmagan" size={15} className="shrink-0 text-[#ff453a]" fill="currentColor" />
  );
}
