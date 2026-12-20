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

  const plannedDoneCount = dates.filter((d) => {
    const wd = weekdayOf(d);
    return isWorkoutWeekday(wd) && (doneDates.has(d) || doneWeekdays.has(wd));
  }).length;
  const ringR = 14;
  const ringC = 2 * Math.PI * ringR;
  const ringRatio = Math.min(1, plannedDoneCount / 4);

  return (
    <section aria-label="Haftalik ko'rinish" className="ios-card rounded-[20px] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg
            aria-hidden
            viewBox="0 0 36 36"
            className="h-9 w-9 shrink-0"
          >
            <circle cx={18} cy={18} r={ringR} fill="none" stroke="rgba(48, 209, 88, 0.2)" strokeWidth={4.5} />
            <circle
              cx={18}
              cy={18}
              r={ringR}
              fill="none"
              stroke="#30d158"
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeDasharray={ringC}
              strokeDashoffset={ringC * (1 - ringRatio)}
              transform="rotate(-90 18 18)"
              style={{ transition: "stroke-dashoffset 400ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          </svg>
          <div>
            <h2 className="text-[16px] font-semibold leading-tight text-text">Bu hafta</h2>
            <p className="mt-0.5 text-[13px] text-muted tabular">{plannedDoneCount} / 4 mashg&apos;ulot</p>
          </div>
        </div>
        <span
          className="inline-flex items-center gap-1 rounded-full bg-[#ff9f0a]/16 px-2.5 py-1 text-[14px] font-semibold text-[#ff9f0a] tabular"
          aria-label={`Streak: ${streak}`}
        >
          <Flame aria-hidden size={16} strokeWidth={2.25} /> {streak}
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
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className={`text-[12px] font-medium ${isToday ? "text-[#30d158]" : planned ? "text-[#aeaeb2]" : "text-muted/70"}`}>
                {DAY_SHORT[wd]}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-semibold tabular transition-colors ${
                  done
                    ? "bg-[#30d158] text-black"
                    : planned
                    ? "bg-[#2c2c2e] text-text"
                    : "text-muted"
                } ${isToday ? "ring-2 ring-[#30d158] ring-offset-2 ring-offset-[#1c1c1e]" : ""}`}
              >
                {done ? <Check aria-hidden size={17} strokeWidth={2.8} /> : Number(d.slice(8))}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
