"use client";

import { Check, Flame } from "lucide-react";
import type { SessionLog } from "@/data/types";
import { DAY_SHORT, computeStreak, isWorkoutWeekday, mondayOf, weekDates, weekdayOf } from "@/lib/date";

export function WeekStrip({ today, sessions }: { today: string; sessions: SessionLog[] }) {
  const dates = weekDates(today);
  const completed = sessions.filter((s) => s.completed);
  const thisMonday = mondayOf(today);
  // Bu haftada bajarilgan mashg'ulot kunlari (sana yoki rejadagi kun bo'yicha)
  const doneDates = new Set(completed.map((s) => s.date));
  const doneWeekdays = new Set(completed.filter((s) => mondayOf(s.date) === thisMonday).map((s) => s.weekday));
  const streak = computeStreak(completed, today);

  return (
    <section aria-label="Haftalik ko'rinish" className="glass-card rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-text">Bu hafta</h2>
        <span className="flex items-center gap-1 font-bold text-accent-text drop-shadow-[0_0_8px_rgba(74,222,128,0.4)]" aria-label={`Streak: ${streak}`}>
          <Flame aria-hidden size={20} className="text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" /> {streak}
        </span>
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {dates.map((d) => {
          const wd = weekdayOf(d);
          const planned = isWorkoutWeekday(wd);
          const done = doneDates.has(d) || (planned && doneWeekdays.has(wd));
          const isToday = d === today;
          return (
            <li
              key={d}
              aria-label={`${DAY_SHORT[wd]} ${Number(d.slice(8))}${done ? ", bajarildi" : planned ? ", mashg'ulot kuni" : ", dam"}`}
              className={`flex flex-col items-center gap-1 rounded-2xl py-2 ${isToday ? "ring-2 ring-accent" : ""}`}
            >
              <span className={`text-xs font-medium ${planned ? "text-text" : "text-muted"}`}>{DAY_SHORT[wd]}</span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold tabular ${
                  done ? "bg-accent text-accent-ink" : planned ? "bg-surface-2" : "text-muted"
                }`}
              >
                {done ? <Check aria-hidden size={18} strokeWidth={3} /> : Number(d.slice(8))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
