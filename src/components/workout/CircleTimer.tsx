"use client";

import { useEffect, useId, useState } from "react";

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

const R = 90; // progress halqasi
const C = 2 * Math.PI * R;
const TICKS = 60;

const fmt = (sec: number) => {
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : String(ss);
};

/** Doira ustidagi nuqta (0° — tepada, soat strelkasi bo'yicha). */
const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] as const;
};

/**
 * Sekundomer uslubidagi orqaga sanovchi taymer: ingichka halqa, 60 ta belgi (qolgan vaqt — rangli),
 * progress uchida tutqich, markazda raqamlar va "qoldi · jami". Qolgan vaqt Date.now() asosida hisoblanadi.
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
  const color = isUrgent ? "var(--danger)" : tone === "warn" ? "var(--warn)" : "var(--accent)";
  const activeTicks = Math.ceil(frac * TICKS);
  const [kx, ky] = polar(frac * 360, R);
  const faceId = `timer-face-${useId().replace(/:/g, "")}`;

  return (
    <div
      className={`@container relative mx-auto aspect-square w-full ${
        compact ? "max-w-[min(64vw,240px)]" : "max-w-[min(82vw,340px)]"
      } short:max-w-[min(52vh,250px)] lowh:max-w-[240px] lg:max-w-[400px]`}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full overflow-visible" aria-hidden>
        <defs>
          <radialGradient id={faceId} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--surface-2)" />
            <stop offset="100%" stopColor="var(--bg)" />
          </radialGradient>
        </defs>

        {/* Yuz va tashqi trek */}
        <circle cx="100" cy="100" r="96" fill={`url(#${faceId})`} />
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--border)" strokeWidth="5" />

        {/* 60 ta belgi: qolgan vaqtga to'g'ri keladiganlari — rangli */}
        {Array.from({ length: TICKS }, (_, i) => {
          const major = i % 5 === 0;
          const [x1, y1] = polar((i * 360) / TICKS, major ? 76 : 79);
          const [x2, y2] = polar((i * 360) / TICKS, 83);
          const active = i < activeTicks;
          return (
            <line
              key={i}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke={active ? color : "var(--border)"}
              strokeOpacity={active ? (major ? 0.95 : 0.55) : 1}
              strokeWidth={major ? 2.2 : 1.3}
              strokeLinecap="round"
              style={{ transition: "stroke 300ms ease" }}
            />
          );
        })}

        {/* Progress yoyi (tepadan, soat strelkasi bo'yicha) */}
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - frac)}
          transform="rotate(-90 100 100)"
          style={{ transition: running ? "stroke-dashoffset 250ms linear, stroke 300ms ease" : "stroke 300ms ease" }}
        />
        {/* Tutqich — progress uchida */}
        {frac > 0 && (
          <g>
            <circle cx={kx.toFixed(2)} cy={ky.toFixed(2)} r="6.5" fill={color} />
            <circle cx={kx.toFixed(2)} cy={ky.toFixed(2)} r="2.6" fill="var(--bg)" />
          </g>
        )}
      </svg>

      <div
        className="absolute inset-0 flex select-none flex-col items-center justify-center"
        role="timer"
        aria-label={`${label}: ${shown} soniya qoldi`}
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted short:text-[10px]">{label}</span>
        {/* Raqam: har soniyada yengil "pop", oxirgi 3 soniyada — qizil va tebranish */}
        <span
          key={shown}
          className={`tabular my-1 font-extrabold leading-none tracking-tight ${
            isUrgent ? "timer-digit-urgent" : running ? "timer-digit-active" : "opacity-70"
          }`}
          style={{
            // Shrift doiraning o'z o'lchamiga bog'liq (cqw) — halqa ichida qoladi; kamida 72px.
            fontSize: text.length > 2 ? "max(72px, 25cqw)" : "max(72px, 33cqw)",
            color: isUrgent ? "var(--danger)" : "var(--text)",
          }}
        >
          {text}
        </span>
        {total > 0 && (
          <span className="tabular text-xs font-medium text-muted short:text-[10px]">
            jami {fmt(Math.round(total))}
          </span>
        )}
      </div>
    </div>
  );
}
