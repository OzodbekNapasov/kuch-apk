"use client";

import { useEffect, useState } from "react";

const PIECES = [
  { x: 10, delay: 0, dur: 1.9, color: "#30d158", size: 8, rot: 25 },
  { x: 18, delay: 0.12, dur: 2.1, color: "#ff9f0a", size: 7, rot: -40 },
  { x: 26, delay: 0.05, dur: 1.8, color: "#0a84ff", size: 9, rot: 55 },
  { x: 35, delay: 0.2, dur: 2.3, color: "#30d158", size: 7, rot: -20 },
  { x: 44, delay: 0.08, dur: 2.0, color: "#ffd60a", size: 8, rot: 70 },
  { x: 52, delay: 0.16, dur: 2.2, color: "#5ee37d", size: 9, rot: -55 },
  { x: 61, delay: 0.04, dur: 1.95, color: "#ff9f0a", size: 7, rot: 35 },
  { x: 70, delay: 0.18, dur: 2.15, color: "#0a84ff", size: 8, rot: -30 },
  { x: 79, delay: 0.1, dur: 1.85, color: "#30d158", size: 9, rot: 45 },
  { x: 88, delay: 0.22, dur: 2.05, color: "#ffd60a", size: 7, rot: -65 },
  { x: 14, delay: 0.3, dur: 2.2, color: "#5ee37d", size: 6, rot: 15 },
  { x: 48, delay: 0.28, dur: 2.0, color: "#30d158", size: 7, rot: -45 },
  { x: 65, delay: 0.25, dur: 2.3, color: "#ffd60a", size: 6, rot: 60 },
  { x: 84, delay: 0.32, dur: 1.9, color: "#0a84ff", size: 8, rot: -15 },
];

/** Mashg'ulot yakuni yoki shaxsiy rekord (PR) uchun yengil CSS konfetti animatsiyasi. */
export function CelebrationBurst({ active }: { active: boolean }) {
  const [visible, setVisible] = useState(active);

  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setVisible(false), 2800);
    return () => window.clearTimeout(t);
  }, [active]);

  if (!visible) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-72 overflow-hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className="kuch-confetti-piece absolute top-0 rounded-[2px]"
          style={{
            left: `${p.x}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.45}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}
