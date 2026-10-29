"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Info, Play } from "lucide-react";
import { dayTitle, isEasyBlock, isEmptyDay, type Weekday } from "@/data/types";
import { ExerciseCard } from "@/components/ExerciseCard";
import { Button, ConfirmDialog, Page, Skeleton } from "@/components/ui";
import { needsProgression } from "@/engine/progression";
import { lastResult } from "@/engine/stats";
import { DAY_NAMES } from "@/lib/date";
import { blockKindLabel, formatMinutes } from "@/lib/format";
import { useDayPlan, useStartWorkout } from "@/lib/useWorkout";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup } from "@/store/program";

/** Blok to'rdagi ustunlar soni: mashqlar soniga teng (keng ekranda 3 tagacha). */
const blockSpan = (n: number) => (n >= 3 ? "md:col-span-2 xl:col-span-3" : n === 2 ? "md:col-span-2" : "");
const blockInnerCols = (n: number) => (n >= 3 ? "md:grid-cols-2 xl:grid-cols-3" : n === 2 ? "md:grid-cols-2" : "");

export function DayView({ weekday }: { weekday: Weekday }) {
  const hydrated = useHydrated();
  const { day, seconds } = useDayPlan(weekday);
  const lookup = useLookup();
  const sessions = useHistory((s) => s.sessions);
  const start = useStartWorkout();
  const router = useRouter();
  const hasActive = useActive((s) => s.player != null && s.player.status !== "finished");
  const [confirm, setConfirm] = useState(false);

  const go = () => {
    if (start(weekday)) router.push("/workout");
  };

  return (
    <Page>
      <header className="px-4 pb-2 pt-[calc(1rem+env(safe-area-inset-top))] lg:pb-6 lg:pt-8">
        <Link href="/" className="-ml-2 inline-flex min-h-12 items-center gap-2 rounded-2xl px-2 text-muted">
          <ArrowLeft aria-hidden size={20} /> Ortga
        </Link>
        <h1 className="mt-1 text-2xl font-bold lg:text-3xl">{DAY_NAMES[weekday]}</h1>
        <p className="text-muted">
          {dayTitle(day)}
          {hydrated && !isEmptyDay(day) && ` · ${formatMinutes(seconds)}`}
        </p>
      </header>

      {!hydrated ? (
        <div className="space-y-4 px-4">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : (
        // Keng ekranda bloklar to'rga joylanadi: blok o'z mashqlari soniga qarab ustun egallaydi —
        // bitta mashqli bloklar yonma-yon turadi, chetlarda bo'sh joy qolmaydi.
        <div className="grid grid-flow-row-dense grid-cols-1 gap-x-4 gap-y-8 px-4 md:grid-cols-2 xl:grid-cols-3">
          {isEmptyDay(day) && (
            <p className="glass-card rounded-3xl p-6 text-center text-muted md:col-span-full">
              Bu kun uchun mashqlar hali kiritilmagan.
            </p>
          )}
          {day.blocks.filter((b) => b.items.length > 0).map((b) => (
            <section key={b.id} aria-labelledby={`h-${b.id}`} className={blockSpan(b.items.length)}>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id={`h-${b.id}`} className="text-xl font-bold">
                  {blockKindLabel(b)}
                </h2>
                <span className="text-muted">
                  {isEasyBlock(b)
                    ? `${b.items.length} harakat`
                    : `${b.rounds} ${b.kind === "straight" ? "set" : "aylanish"}${b.restSeconds ? ` · dam ${b.restSeconds} s` : ""}`}
                </span>
              </div>
              {b.note && (
                <p className="mb-3 flex gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-warn backdrop-blur-md" role="note">
                  <Info aria-hidden className="mt-0.5 shrink-0" size={16} />
                  {b.note}
                </p>
              )}
              <div className={`grid grid-cols-1 gap-4 ${blockInnerCols(b.items.length)}`}>
                {b.items.map((p, i) => {
                  const ex = lookup(p.exerciseId);
                  if (!ex) return null;
                  const main = !isEasyBlock(b);
                  return (
                    <ExerciseCard
                      key={`${p.exerciseId}-${i}`}
                      exercise={ex}
                      p={p}
                      lastValue={main ? lastResult(ex.id, sessions) : undefined}
                      progression={main && needsProgression(p, b.rounds, sessions, lookup)}
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="sticky bottom-20 z-30 mt-6 px-4 pb-2 lg:bottom-6 lg:flex lg:justify-end">
        {/* Tugma yarim shaffof — ostidagi kartalar ko'rinmasligi uchun to'liq fonli o'ram */}
        <div className="rounded-2xl bg-bg lg:w-80">
          <Button
            variant="primary"
            size="xl"
            className="w-full shadow-lg"
            disabled={!hydrated || isEmptyDay(day)}
            onClick={() => (hasActive ? setConfirm(true) : go())}
          >
            <Play aria-hidden fill="currentColor" size={22} /> Boshlash
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Yangi mashg'ulot boshlansinmi?"
        message="Tugallanmagan mashg'ulot bor. Yangisini boshlasangiz, u saqlanmasdan o'chadi."
        confirmLabel="Boshlash"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={go}
      />
    </Page>
  );
}
