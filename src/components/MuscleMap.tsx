"use client";

import { memo, useState } from "react";
import { activeMuscleNames, MUSCLE_LABELS_UZ, type MuscleGroupId, type MuscleHeat } from "@/engine/muscles";

function fillFor(heat: MuscleHeat, id: MuscleGroupId): string {
  const lvl = heat[id];
  if (lvl === 2) return "#30d158";
  if (lvl === 1) return "#ff9f0a";
  return "#2c2c2e";
}

function opacityFor(heat: MuscleHeat, id: MuscleGroupId): number {
  const lvl = heat[id];
  if (lvl === 2) return 0.95;
  if (lvl === 1) return 0.72;
  return 0.75;
}

interface MuscleProps {
  heat: MuscleHeat;
  selected: MuscleGroupId | null;
  onSelect: (id: MuscleGroupId) => void;
}

function FrontBody({ heat, selected, onSelect }: MuscleProps) {
  const m = (id: MuscleGroupId) => ({
    fill: fillFor(heat, id),
    fillOpacity: opacityFor(heat, id),
    stroke: selected === id ? "#ffffff" : "rgba(0,0,0,0.45)",
    strokeWidth: selected === id ? 1.5 : 0.8,
    className: "cursor-pointer transition-all duration-300",
    onClick: () => onSelect(id),
  });

  return (
    <svg viewBox="0 0 120 220" className="h-full w-full" role="img" aria-label="Tana old ko'rinishi">
      {/* Siluet: bosh va bo'yin */}
      <circle cx="60" cy="20" r="11" fill="#2c2c2e" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
      <rect x="54" y="31" width="12" height="9" rx="3" fill="#2c2c2e" />

      {/* Trapetsiya (old yuqori) */}
      <path d="M52 38 L42 43 L48 48 L56 42 Z" {...m("traps")} />
      <path d="M68 38 L78 43 L72 48 L64 42 Z" {...m("traps")} />

      {/* Old va o'rta yelka */}
      <path d="M41 43 C32 45 29 53 31 62 L39 60 L43 48 Z" {...m("front_delts")} />
      <path d="M79 43 C88 45 91 53 89 62 L81 60 L77 48 Z" {...m("front_delts")} />

      {/* Ko'krak */}
      <path d="M43 46 L59 46 L59 64 C52 66 44 63 42 57 Z" {...m("chest")} />
      <path d="M77 46 L61 46 L61 64 C68 66 76 63 78 57 Z" {...m("chest")} />

      {/* Biceps */}
      <path d="M31 63 L39 61 L37 84 L29 83 Z" {...m("biceps")} />
      <path d="M89 63 L81 61 L83 84 L91 83 Z" {...m("biceps")} />

      {/* Bilak */}
      <path d="M29 85 L37 86 L33 111 L26 110 Z" {...m("forearms")} />
      <path d="M91 85 L83 86 L87 111 L94 110 Z" {...m("forearms")} />
      {/* Kaftlar */}
      <ellipse cx="29" cy="117" rx="4" ry="6" fill="#252528" />
      <ellipse cx="91" cy="117" rx="4" ry="6" fill="#252528" />

      {/* Press (markaziy) */}
      <rect x="52" y="66" width="16" height="36" rx="5" {...m("abs")} />
      <line x1="60" y1="68" x2="60" y2="100" stroke="rgba(0,0,0,0.35)" strokeWidth="1" pointerEvents="none" />
      <line x1="53" y1="77" x2="67" y2="77" stroke="rgba(0,0,0,0.35)" strokeWidth="1" pointerEvents="none" />
      <line x1="53" y1="87" x2="67" y2="87" stroke="rgba(0,0,0,0.35)" strokeWidth="1" pointerEvents="none" />

      {/* Yon qorin */}
      <path d="M43 65 L51 67 L51 99 L44 96 Z" {...m("obliques")} />
      <path d="M77 65 L69 67 L69 99 L76 96 Z" {...m("obliques")} />

      {/* Chanoq */}
      <path d="M44 102 L76 102 L79 114 L60 119 L41 114 Z" fill="#232326" />

      {/* Son oldi (kvadriceps) */}
      <path d="M41 116 L58 119 L55 159 L42 158 C39 144 39 129 41 116 Z" {...m("quads")} />
      <path d="M79 116 L62 119 L65 159 L78 158 C81 144 81 129 79 116 Z" {...m("quads")} />

      {/* Tizzalar */}
      <ellipse cx="48.5" cy="164" rx="6" ry="4.5" fill="#252528" />
      <ellipse cx="71.5" cy="164" rx="6" ry="4.5" fill="#252528" />

      {/* Boldir */}
      <path d="M43 170 L54 170 L52 204 L45 204 Z" {...m("calves")} />
      <path d="M77 170 L66 170 L68 204 L75 204 Z" {...m("calves")} />

      {/* Oyoq panjalari */}
      <ellipse cx="48" cy="210" rx="6" ry="3.5" fill="#252528" />
      <ellipse cx="72" cy="210" rx="6" ry="3.5" fill="#252528" />
    </svg>
  );
}

function BackBody({ heat, selected, onSelect }: MuscleProps) {
  const m = (id: MuscleGroupId) => ({
    fill: fillFor(heat, id),
    fillOpacity: opacityFor(heat, id),
    stroke: selected === id ? "#ffffff" : "rgba(0,0,0,0.45)",
    strokeWidth: selected === id ? 1.5 : 0.8,
    className: "cursor-pointer transition-all duration-300",
    onClick: () => onSelect(id),
  });

  return (
    <svg viewBox="0 0 120 220" className="h-full w-full" role="img" aria-label="Tana orqa ko'rinishi">
      {/* Bosh va bo'yin */}
      <circle cx="60" cy="20" r="11" fill="#2c2c2e" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
      <rect x="54" y="31" width="12" height="8" rx="3" fill="#2c2c2e" />

      {/* Trapetsiya va kuraklar */}
      <path d="M52 38 L68 38 L78 46 L68 70 L60 74 L52 70 L42 46 Z" {...m("traps")} />

      {/* Orqa yelka */}
      <path d="M41 44 C32 46 29 54 31 63 L40 60 L44 48 Z" {...m("rear_delts")} />
      <path d="M79 44 C88 46 91 54 89 63 L80 60 L76 48 Z" {...m("rear_delts")} />

      {/* Keng orqa (lats) */}
      <path d="M42 58 L52 70 L53 88 L44 85 Z" {...m("lats")} />
      <path d="M78 58 L68 70 L67 88 L76 85 Z" {...m("lats")} />

      {/* Bel (lower back) */}
      <path d="M53 74 L67 74 L70 100 L50 100 Z" {...m("lower_back")} />

      {/* Triceps */}
      <path d="M31 64 L40 62 L37 85 L29 84 Z" {...m("triceps")} />
      <path d="M89 64 L80 62 L83 85 L91 84 Z" {...m("triceps")} />

      {/* Bilak */}
      <path d="M29 86 L37 87 L33 111 L26 110 Z" {...m("forearms")} />
      <path d="M91 86 L83 87 L87 111 L94 110 Z" {...m("forearms")} />
      <ellipse cx="29" cy="117" rx="4" ry="6" fill="#252528" />
      <ellipse cx="91" cy="117" rx="4" ry="6" fill="#252528" />

      {/* Dumba (glutes) */}
      <path d="M43 102 L59 102 L59 124 C50 125 42 121 41 113 Z" {...m("glutes")} />
      <path d="M77 102 L61 102 L61 124 C70 125 78 121 79 113 Z" {...m("glutes")} />

      {/* Son orqasi (hamstrings) */}
      <path d="M42 125 L58 126 L55 161 L43 160 Z" {...m("hamstrings")} />
      <path d="M78 125 L62 126 L65 161 L77 160 Z" {...m("hamstrings")} />

      {/* Tizza orqasi */}
      <ellipse cx="49" cy="165" rx="5.5" ry="3.5" fill="#252528" />
      <ellipse cx="71" cy="165" rx="5.5" ry="3.5" fill="#252528" />

      {/* Boldir */}
      <path d="M43 170 L55 170 L52 204 L45 204 Z" {...m("calves")} />
      <path d="M77 170 L65 170 L68 204 L75 204 Z" {...m("calves")} />

      {/* Tovon */}
      <ellipse cx="48" cy="210" rx="5.5" ry="3.5" fill="#252528" />
      <ellipse cx="72" cy="210" rx="5.5" ry="3.5" fill="#252528" />
    </svg>
  );
}

/**
 * Fitbod / MuscleWiki uslubidagi interaktiv old+orqa anatomik muskul xaritasi.
 * Yashil — asosiy muskullar, to'q sariq — yordamchi muskullar.
 */
export const MuscleMap = memo(function MuscleMap({
  heat,
  compact = false,
  title,
}: {
  heat: MuscleHeat;
  compact?: boolean;
  title?: string;
}) {
  const [selected, setSelected] = useState<MuscleGroupId | null>(null);
  const { primary, secondary } = activeMuscleNames(heat);
  const hasAny = primary.length > 0 || secondary.length > 0;
  if (!hasAny) return null;

  const toggle = (id: MuscleGroupId) => setSelected((prev) => (prev === id ? null : id));

  return (
    <div className={`rounded-[18px] border-[0.5px] border-white/[0.08] bg-[#141416] ${compact ? "p-3" : "p-4"}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
          {title ?? "Ishlaydigan muskullar"}
        </p>
        <div className="flex items-center gap-3 text-[11px] font-medium text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#30d158]" /> Asosiy
          </span>
          {secondary.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#ff9f0a]" /> Yordamchi
            </span>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-2 items-center gap-2 ${compact ? "mx-auto max-w-[230px]" : "mx-auto max-w-[270px]"}`}>
        <div className="flex flex-col items-center">
          <div className={compact ? "h-36 w-24" : "h-44 w-28"}>
            <FrontBody heat={heat} selected={selected} onSelect={toggle} />
          </div>
          <span className="mt-1 text-[11px] font-medium text-muted">Old</span>
        </div>
        <div className="flex flex-col items-center">
          <div className={compact ? "h-36 w-24" : "h-44 w-28"}>
            <BackBody heat={heat} selected={selected} onSelect={toggle} />
          </div>
          <span className="mt-1 text-[11px] font-medium text-muted">Orqa</span>
        </div>
      </div>

      {selected ? (
        <p className="mt-2.5 text-center text-[12.5px] font-semibold text-text">
          {MUSCLE_LABELS_UZ[selected]}{" "}
          <span className="font-normal text-muted">
            — {heat[selected] === 2 ? "asosiy yuklama" : heat[selected] === 1 ? "yordamchi yuklama" : "damda"}
          </span>
        </p>
      ) : (
        <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
          {primary.slice(0, compact ? 4 : 6).map((name) => (
            <span
              key={name}
              className="rounded-full bg-[#30d158]/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#30d158]"
            >
              {name}
            </span>
          ))}
          {secondary.slice(0, compact ? 2 : 4).map((name) => (
            <span
              key={name}
              className="rounded-full bg-[#ff9f0a]/14 px-2.5 py-0.5 text-[11.5px] font-medium text-[#ff9f0a]"
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
});
