"use client";

import { useEffect, useState } from "react";

/** Faqat shu komponentni qayta chizadigan "hozirgi vaqt" (250 ms) — qolgan UI qayta renderlanmaydi. */
export function useNow(intervalMs = 250, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, active]);
  return now;
}

const R = 88;
const C = 2 * Math.PI * R;

/** Katta doira shaklidagi orqaga sanovchi taymer. Qolgan vaqt Date.now() asosida hisoblanadi. */
export function CircleTimer({
  total,
  remainingAt,
  running,
  label,
  tone = "accent",
  compact,
}: {
  total: number;
  remainingAt: (now: number) => number;
  running: boolean;
  label: string;
  tone?: "accent" | "warn";
  /** Ostida qo'shimcha matn (eslatma) bo'lsa — doira kichikroq */
  compact?: boolean;
}) {
  const now = useNow(250, running);
  const rem = Math.max(0, remainingAt(now));
  const shown = Math.ceil(rem - 0.001);
  const frac = total > 0 ? Math.min(1, rem / total) : 0;
  const mm = Math.floor(shown / 60);
  const ss = shown % 60;
  const text = mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : String(ss);
  const isUrgent = running && shown > 0 && shown <= 3;
  const color = tone === "warn" || isUrgent ? "var(--warn)" : "var(--accent)";

  return (
    <div
      className={`@container relative mx-auto aspect-square w-full ${
        compact ? "max-w-[min(64vw,240px)]" : "max-w-[min(82vw,340px)]"
      } short:max-w-[min(52vh,250px)] lowh:max-w-[240px] lg:max-w-[400px]`}
    >
      {/* Glassmorphism fon nuri */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full opacity-40 blur-2xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle, ${isUrgent ? "rgba(251, 191, 36, 0.4)" : "rgba(34, 197, 94, 0.3)"} 0%, transparent 70%)`,
        }}
      />

      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
        {/* Ichki shaffof disk */}
        <circle cx="100" cy="100" r={R} fill="rgba(18, 24, 34, 0.45)" />

        {/* Orqa fon aylanasi (Glass border) */}
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="11"
        />

        {/* Faol taymer aylanasi (Neon Glow bilan) */}
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={color}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - frac)}
          style={{
            transition: running ? "stroke-dashoffset 250ms linear, stroke 300ms ease" : undefined,
            filter: `drop-shadow(0 0 ${isUrgent ? "10px" : "6px"} ${color})`,
          }}
        />
      </svg>

      <div
        className="absolute inset-0 flex flex-col items-center justify-center select-none"
        role="timer"
        aria-label={`${label}: ${shown} soniya qoldi`}
      >
        {/* Raqam animatsiyasi: har bir soniyada pop-in, oxirgi 3 soniyada urgent neon tebranish */}
        <span
          key={shown}
          className={`tabular font-extrabold leading-none ${
            isUrgent ? "timer-digit-urgent text-warn" : running ? "timer-digit-active text-text" : "text-text"
          }`}
          style={{
            // Shrift doiraning o'z o'lchamiga bog'liq (cqw) — "1:08" ham halqa ichida qoladi; kamida 72px.
            fontSize: text.length > 2 ? "max(72px, 30cqw)" : "max(72px, 40cqw)",
            textShadow: isUrgent
              ? "0 0 24px rgba(251, 191, 36, 0.6), 0 0 40px rgba(251, 191, 36, 0.3)"
              : "0 0 20px rgba(34, 197, 94, 0.25)",
          }}
        >
          {text}
        </span>
        <span className="mt-2 text-sm font-semibold tracking-wider uppercase text-muted backdrop-blur-md px-3 py-0.5 rounded-full border border-white/10 bg-white/[0.04] short:mt-0 short:text-xs">
          {label}
        </span>
      </div>
    </div>
  );
}
