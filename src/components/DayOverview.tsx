"use client";

import { isEasyBlock, type WorkoutDay } from "@/data/types";
import { useLookup } from "@/store/program";
import { blockKindLabel, prescriptionLabel } from "@/lib/format";

/** Kun bloklari qisqa ro'yxati (bosh sahifa uchun — iOS inset-grouped uslubida). */
export function DayOverview({ day }: { day: WorkoutDay }) {
  const lookup = useLookup();
  return (
    <ol className="overflow-hidden rounded-[16px] border-[0.5px] border-white/[0.06] bg-[#2c2c2e]/65 divide-y-[0.5px] divide-border">
      {day.blocks.map((b) => {
        const easy = isEasyBlock(b);
        return (
          <li key={b.id} className="px-3.5 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[15px] font-semibold text-text">{blockKindLabel(b)}</span>
              <span className="shrink-0 text-[13px] font-medium text-muted tabular">
                {easy ? `${b.items.length} harakat` : `${b.rounds} ${b.kind === "straight" ? "set" : "aylanish"}`}
              </span>
            </div>
            {!easy && (
              <ul className="mt-1.5 space-y-1 text-[14px] text-[#aeaeb2]">
                {b.items.map((p, i) => {
                  const ex = lookup(p.exerciseId);
                  return (
                    <li key={`${p.exerciseId}-${i}`} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {p.focus && <span className="mr-1.5 font-medium text-[#30d158]">{p.focus}:</span>}
                        {ex?.nameUz ?? p.exerciseId}
                      </span>
                      <span className="shrink-0 font-medium text-text/85 tabular">{prescriptionLabel(p, ex, false)}</span>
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
