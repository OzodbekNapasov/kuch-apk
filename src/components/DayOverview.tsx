"use client";

import { isEasyBlock, type WorkoutDay } from "@/data/types";
import { useLookup } from "@/store/program";
import { blockKindLabel, prescriptionLabel } from "@/lib/format";

/** Kun bloklari qisqa ro'yxati (bosh sahifa uchun). */
export function DayOverview({ day }: { day: WorkoutDay }) {
  const lookup = useLookup();
  return (
    <ol className="space-y-3">
      {day.blocks.map((b) => {
        const easy = isEasyBlock(b);
        return (
          <li key={b.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{blockKindLabel(b)}</span>
              <span className="shrink-0 text-sm text-muted">
                {easy ? `${b.items.length} harakat` : `${b.rounds} ${b.kind === "straight" ? "set" : "aylanish"}`}
              </span>
            </div>
            {!easy && (
              <ul className="mt-1 space-y-0.5 text-[15px] text-muted">
                {b.items.map((p, i) => {
                  const ex = lookup(p.exerciseId);
                  return (
                    <li key={`${p.exerciseId}-${i}`} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {p.focus && <span className="mr-1.5 font-medium text-accent-text">{p.focus}:</span>}
                        {ex?.nameUz ?? p.exerciseId}
                      </span>
                      <span className="shrink-0 tabular">{prescriptionLabel(p, ex, false)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
