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
  const base = `flex items-center justify-center gap-2 rounded-2xl border font-semibold transition active:scale-95 ${
    compact ? "h-11 w-11" : "min-h-12 flex-1 px-3"
  }`;
  return (
    <div className={`flex gap-2 ${compact ? "" : "w-full"}`} role="group" aria-label={`${name}: baho`}>
      <button
        type="button"
        aria-pressed={rating === "like"}
        aria-label={compact ? "Yoqdi" : undefined}
        onClick={() => press("like")}
        className={`${base} ${
          rating === "like" ? "border-accent/60 bg-accent-soft text-accent-text" : "border-white/10 bg-white/[0.04] text-muted hover:text-text"
        }`}
      >
        <ThumbsUp aria-hidden size={compact ? 18 : 20} fill={rating === "like" ? "currentColor" : "none"} />
        {!compact && "Yoqdi"}
      </button>
      <button
        type="button"
        aria-pressed={rating === "dislike"}
        aria-label={compact ? "Yoqmadi" : undefined}
        onClick={() => press("dislike")}
        className={`${base} ${
          rating === "dislike" ? "border-danger/60 bg-danger/15 text-danger" : "border-white/10 bg-white/[0.04] text-muted hover:text-text"
        }`}
      >
        <ThumbsDown aria-hidden size={compact ? 18 : 20} fill={rating === "dislike" ? "currentColor" : "none"} />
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
    <ThumbsUp aria-label="Yoqqan" size={16} className="shrink-0 text-accent-text" fill="currentColor" />
  ) : (
    <ThumbsDown aria-label="Yoqmagan" size={16} className="shrink-0 text-danger" fill="currentColor" />
  );
}
