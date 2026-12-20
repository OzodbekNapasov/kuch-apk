"use client";

import { useMemo, useState } from "react";
import { ChevronDown, TrendingUp } from "lucide-react";
import type { Exercise, Prescription } from "@/data/types";
import { prescriptionLabel, sideWord } from "@/lib/format";
import { musclesFromLabels } from "@/engine/muscles";
import { PROGRESSION_HINT } from "@/engine/progression";
import { ExerciseAnimation } from "./ExerciseAnimation";
import { MuscleMap } from "./MuscleMap";
import { VideoButton } from "./VideoButton";
import { Chip } from "./ui";

export function TechniqueDetails({ exercise }: { exercise: Exercise }) {
  const heat = useMemo(() => musclesFromLabels(exercise.muscles), [exercise.muscles]);
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      <MuscleMap heat={heat} compact />
      {!exercise.cues.length && !exercise.mistakes.length && !exercise.breathing && (
        <p className="text-[15px] text-muted">Bu mashq uchun texnika matni yo&apos;q — videodan tekshirib oling.</p>
      )}
      {exercise.cues.length > 0 && (
        <div>
          <h4 className="mb-1 font-semibold text-text">Texnika</h4>
          <ol className="list-decimal space-y-1 pl-5 text-[#aeaeb2]">
            {exercise.cues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
        </div>
      )}
      {exercise.mistakes.length > 0 && (
        <div>
          <h4 className="mb-1 font-semibold text-text">Keng tarqalgan xatolar</h4>
          <ul className="list-disc space-y-1 pl-5 text-[#aeaeb2]">
            {exercise.mistakes.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {exercise.breathing && (
        <p className="text-[#aeaeb2]">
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
    <article className="ios-card rounded-[22px] p-4 sm:p-5">
      {/* Katta va aniq mashq animatsiyasi */}
      <div className="w-full">
        <ExerciseAnimation exercise={exercise} controls cue={exercise.cues[0]} aspect="aspect-[4/3]" />
      </div>
      <div className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[19px] font-bold leading-snug tracking-[-0.015em] text-text">{exercise.nameUz}</h3>
            <p className="mt-0.5 text-[14px] text-muted">{exercise.muscles.join(" · ")}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#30d158]/16 px-3 py-1 text-[14px] font-semibold text-[#30d158] tabular">
            {prescriptionLabel(p, exercise, false)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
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
          <p className="mt-3 flex gap-2 rounded-[14px] bg-[#ff9f0a]/14 px-3.5 py-2.5 text-[13.5px] text-[#ff9f0a]" role="note">
            <TrendingUp aria-hidden className="mt-0.5 shrink-0" size={17} />
            {PROGRESSION_HINT}
          </p>
        )}
        <div className="mt-3 border-t-[0.5px] border-border pt-1">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="ios-press flex min-h-11 w-full items-center justify-between rounded-[12px] px-1 text-[15px] font-semibold text-text hover:bg-white/[0.04]"
          >
            Texnika
            <ChevronDown aria-hidden size={19} className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div className="pb-3 pt-2">
              <TechniqueDetails exercise={exercise} />
            </div>
          )}
        </div>
        <div className="pt-2">
          <VideoButton exercise={exercise} />
        </div>
      </div>
    </article>
  );
}
