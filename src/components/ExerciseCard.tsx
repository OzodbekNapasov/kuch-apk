"use client";

import { useState } from "react";
import { ChevronDown, TrendingUp } from "lucide-react";
import type { Exercise, Prescription } from "@/data/types";
import { prescriptionLabel, sideWord } from "@/lib/format";
import { PROGRESSION_HINT } from "@/engine/progression";
import { ExerciseAnimation } from "./ExerciseAnimation";
import { VideoButton } from "./VideoButton";
import { Chip } from "./ui";

export function TechniqueDetails({ exercise }: { exercise: Exercise }) {
  if (!exercise.cues.length && !exercise.mistakes.length && !exercise.breathing) {
    return <p className="text-muted">Bu mashq uchun texnika matni yo&apos;q — videodan tekshirib oling.</p>;
  }
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      {exercise.cues.length > 0 && (
        <div>
          <h4 className="mb-1 font-semibold text-text">Texnika</h4>
          <ol className="list-decimal space-y-1 pl-5 text-muted">
            {exercise.cues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        </div>
      )}
      {exercise.mistakes.length > 0 && (
        <div>
          <h4 className="mb-1 font-semibold text-text">Keng tarqalgan xatolar</h4>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            {exercise.mistakes.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {exercise.breathing && (
        <p className="text-muted">
          <span className="font-semibold text-text">Nafas: </span>
          {exercise.breathing}
        </p>
      )}
    </div>
  );
}

export function ExerciseCard({
  exercise,
  p,
  progression,
  lastValue,
}: {
  exercise: Exercise;
  p: Prescription;
  progression?: boolean;
  lastValue?: number;
}) {
  const [open, setOpen] = useState(false);
  const unit = exercise.measure === "time" ? " s" : "";
  return (
    <article className="glass-card rounded-3xl p-4 sm:p-5 transition-all">
      {/* Katta va aniq mashq animatsiyasi */}
      <div className="w-full">
        <ExerciseAnimation exercise={exercise} aspect="aspect-[4/3]" />
      </div>
      <div className="px-1 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xl font-bold leading-tight text-text">{exercise.nameUz}</h3>
            <p className="text-sm text-muted mt-0.5">{exercise.muscles.join(" · ")}</p>
          </div>
          <span className="shrink-0 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-base font-bold text-accent-text tabular backdrop-blur-md shadow-[0_0_12px_rgba(34,197,94,0.15)]">
            {prescriptionLabel(p, exercise, false)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.focus && <Chip tone="accent">{p.focus}</Chip>}
          {exercise.perSide && <Chip>{sideWord(exercise)}</Chip>}
          {(p.tempo ?? exercise.tempo) && <Chip>Tempo {p.tempo ?? exercise.tempo}</Chip>}
          {lastValue != null && (
            <Chip>
              O&apos;tgan safar: {lastValue}
              {unit}
            </Chip>
          )}
        </div>
        {progression && (
          <p className="mt-3 flex gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-warn backdrop-blur-md" role="note">
            <TrendingUp aria-hidden className="shrink-0 mt-0.5" size={18} />
            {PROGRESSION_HINT}
          </p>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="mt-3 flex min-h-12 w-full items-center justify-between rounded-2xl px-2 font-semibold text-text hover:bg-white/[0.06] transition"
        >
          Texnika
          <ChevronDown aria-hidden className={`transition ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="pb-3 pt-2">
            <TechniqueDetails exercise={exercise} />
          </div>
        )}
        <div className="pt-2">
          <VideoButton exercise={exercise} />
        </div>
      </div>
    </article>
  );
}
