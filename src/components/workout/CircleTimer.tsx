"use client";

import { useEffect, useId, useState } from "react";

/** Faqat shu komponentni qayta chizadigan "hozirgi vaqt" (250 ms) — qolgan UI qayta renderlanmaydi. */
export function useNow(intervalMs = 250, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const raf = window.requestAnimationFrame(() => setNow(Date.now()));
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [intervalMs, active]);
  return now;
}

const R = 82; // Apple Watch Activity Ring radiusi
const STROKE = 17;
const C = 2 * Math.PI * R;

const fmt = (sec: number) => {
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : String(ss);
};

/**
 * Apple Watch Activity Ring uslubidagi orqaga sanovchi taymer:
 * qalin yumaloq uchli halqa, rangli gradient va shaffof iz, markazda katta SF Pro raqamlar.
 */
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
  const text = fmt(shown);
  const isUrgent = running && shown > 0 && shown <= 3;

  const uid = useId().replace(/:/g, "");
  const gradId = `ring-grad-${uid}`;
  const shadowId = `ring-shadow-${uid}`;

  const [startColor, endColor, trackColor] = isUrgent
    ? ["#ff453a", "#ff6961", "rgba(255, 69, 58, 0.2)"]
    : tone === "warn"
      ? ["#ff9f0a", "#ffd60a", "rgba(255, 159, 10, 0.18)"]
      : ["#30d158", "#5ee37d", "rgba(48, 209, 88, 0.18)"];

  return (
    <div
      className={`@container relative mx-auto aspect-square w-full ${
        compact ? "max-w-[min(64vw,240px)]" : "max-w-[min(82vw,310px)]"
      } short:max-w-[min(52vh,230px)] lowh:max-w-[225px] lg:max-w-[min(46vh,340px)]`}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
          <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor={startColor} floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Tinted background track */}
        <circle cx="100" cy="100" r={R} fill="none" stroke={trackColor} strokeWidth={STROKE} />

        {/* Activity Ring progress arc */}
        {frac > 0 && (
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - frac)}
            transform="rotate(-90 100 100)"
            filter={`url(#${shadowId})`}
            style={{
              transition: running ? "stroke-dashoffset 250ms linear, stroke 250ms ease" : "stroke 250ms ease",
            }}
          />
        )}
      </svg>

      <div
        className="absolute inset-0 flex select-none flex-col items-center justify-center"
        role="timer"
        aria-label={`${label}: ${shown} soniya qoldi`}
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted short:text-[10px]">{label}</span>
        <span
          key={shown}
          className={`tabular my-1 font-bold leading-none tracking-[-0.03em] ${
            isUrgent ? "timer-digit-urgent" : running ? "timer-digit-active" : "opacity-70"
          }`}
          style={{
            fontSize:
              text.length > 3
                ? "clamp(34px, 21cqw, 82px)"
                : text.length > 2
                  ? "clamp(40px, 25cqw, 92px)"
                  : "clamp(46px, 32cqw, 106px)",
            color: isUrgent ? "#ff453a" : "#ffffff",
          }}
        >
          {text}
        </span>
        {total > 0 && (
          <span className="tabular text-[13px] font-medium text-muted short:text-[10px]">
            jami {fmt(Math.round(total))}
          </span>
        )}
      </div>
    </div>
  );
}
