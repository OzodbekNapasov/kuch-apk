"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronRight, Clock, Moon, Play, TrendingUp } from "lucide-react";
import { WEEKDAYS, dayTitle, isEmptyDay, type Weekday } from "@/data/types";
import { DayOverview } from "@/components/DayOverview";
import { WeekStrip } from "@/components/WeekStrip";
import { Button, Card, ConfirmDialog, Page, PageHeader, Skeleton } from "@/components/ui";
import { progressionList } from "@/engine/progression";
import { progressPercent } from "@/engine/player";
import { unlockAudio } from "@/lib/audio";
import { DAY_NAMES, formatDate, isWorkoutWeekday, mondayOf, nextWorkoutDay } from "@/lib/date";
import { formatMinutes } from "@/lib/format";
import { useDayPlan, useStartWorkout, useToday } from "@/lib/useWorkout";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup, useProgram } from "@/store/program";

function StartButton({ weekday, label = "Boshlash" }: { weekday: Weekday; label?: string }) {
  const start = useStartWorkout();
  const router = useRouter();
  const hasActive = useActive((s) => s.player != null && s.player.status !== "finished");
  const [confirm, setConfirm] = useState(false);
  const go = () => {
    if (start(weekday)) router.push("/workout");
  };
  return (
    <>
      <Button variant="primary" size="xl" className="w-full" onClick={() => (hasActive ? setConfirm(true) : go())}>
        <Play aria-hidden fill="currentColor" size={22} /> {label}
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Yangi mashg'ulot boshlansinmi?"
        message="Tugallanmagan mashg'ulot bor. Yangisini boshlasangiz, u saqlanmasdan o'chadi."
        confirmLabel="Boshlash"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={go}
      />
    </>
  );
}

function ResumeCard() {
  const player = useActive((s) => s.player);
  const clear = useActive((s) => s.clear);
  const dispatch = useActive((s) => s.dispatch);
  const setLive = useActive((s) => s.setLive);
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  if (!player) return null;
  const finished = player.status === "finished";
  // Shu yerda "Davom ettirish" bosildi — /workout'dagi "Davom ettirasizmi?" so'rovi qayta chiqmasin.
  const resume = () => {
    if (!finished) {
      unlockAudio(); // iOS: tegishdan keyin audio yoqiladi
      dispatch({ type: "restore", now: Date.now() });
      setLive(true);
    }
    router.push("/workout");
  };
  return (
    <Card className="border-accent/50">
      <p className="text-sm font-medium text-accent-text">{finished ? "Saqlanmagan natija" : "Tugallanmagan mashg'ulot"}</p>
      <h2 className="mt-1 text-lg font-bold">{player.title}</h2>
      <p className="text-sm text-muted">
        {formatDate(player.date)} · {progressPercent(player)}% bajarildi
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button onClick={() => setConfirm(true)}>Bekor qilish</Button>
        <Button variant="primary" onClick={resume}>
          {!finished && <Play aria-hidden fill="currentColor" size={18} />}
          {finished ? "Xulosaga o'tish" : "Davom ettirish"}
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Mashg'ulot bekor qilinsinmi?"
        message="Kiritilgan natijalar saqlanmaydi."
        confirmLabel="Bekor qilish"
        cancelLabel="Ortga"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          clear();
          setConfirm(false);
        }}
      />
    </Card>
  );
}

function TodayWorkout({ weekday, doneToday }: { weekday: Weekday; doneToday: boolean }) {
  const { day, seconds } = useDayPlan(weekday);
  return (
    <Card>
      <p className="text-sm font-medium text-accent-text">Bugungi mashg&apos;ulot</p>
      <h2 className="mt-1 text-2xl font-bold">{dayTitle(day)}</h2>
      <p className="mb-4 text-muted">
        {DAY_NAMES[weekday]}
        {!isEmptyDay(day) && ` · taxminan ${formatMinutes(seconds).replace("~", "")}`}
      </p>
      <DayOverview day={day} />
      <div className="mt-4">
        {isEmptyDay(day) ? (
          <p className="rounded-2xl bg-surface-2 p-4 text-center text-muted">Bu kun uchun mashqlar hali kiritilmagan.</p>
        ) : doneToday ? (
          <>
            <p className="mb-3 rounded-2xl bg-accent-soft p-3 text-center font-semibold text-accent-text">Bugungi mashg&apos;ulot bajarildi!</p>
            <StartButton weekday={weekday} label="Yana boshlash" />
          </>
        ) : (
          <StartButton weekday={weekday} />
        )}
      </div>
    </Card>
  );
}

function RestDay({ today }: { today: string }) {
  const next = nextWorkoutDay(today);
  const { day, seconds } = useDayPlan(next.weekday);
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Moon aria-hidden className="text-accent-text" />
        <h2 className="text-xl font-bold">Bugun dam — mushaklar dam olishda o&apos;sadi</h2>
      </div>
      <p className="mt-3 text-muted">
        Keyingi mashg&apos;ulot: <span className="font-semibold text-text">{DAY_NAMES[next.weekday]}</span>, {formatDate(next.date)}
      </p>
      <Link href={`/day/${next.weekday}`} className="mt-3 flex items-center justify-between rounded-2xl bg-surface-2 p-3">
        <span>
          <span className="block font-semibold">{dayTitle(day)}</span>
          {!isEmptyDay(day) && <span className="text-sm text-muted">{formatMinutes(seconds)}</span>}
        </span>
        <ChevronRight aria-hidden />
      </Link>
    </Card>
  );
}

function ProgressionHints() {
  const sessions = useHistory((s) => s.sessions);
  const program = useProgram((s) => s.program);
  const lookup = useLookup();
  const items = useMemo(() => progressionList(program, sessions, lookup), [program, sessions, lookup]);
  if (!items.length) return null;
  return (
    <Card className="border-warn/40">
      <h2 className="flex items-center gap-2 font-semibold text-warn">
        <TrendingUp aria-hidden size={20} /> Bu hafta qiyinlashtirish kerak bo&apos;lgan mashqlar
      </h2>
      <ul className="mt-2 space-y-1">
        {items.map((it) => (
          <li key={it.exerciseId}>
            <Link href={`/day/${it.weekday}`} className="flex min-h-11 items-center justify-between gap-2">
              <span>{lookup(it.exerciseId)?.nameUz ?? it.exerciseId}</span>
              <span className="text-sm text-muted">{DAY_NAMES[it.weekday]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">Tushishni 3–4 soniyaga sekinlashtiring, qalinroq rezina qo&apos;shing yoki aylanish qo&apos;shing.</p>
    </Card>
  );
}

function DayPicker() {
  return (
    <section aria-labelledby="pick" className="space-y-2">
      <h2 id="pick" className="px-1 font-semibold">
        Boshqa kunni tanlash
      </h2>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-1">
        {WEEKDAYS.map((wd) => (
          <DayLink key={wd} weekday={wd} />
        ))}
      </div>
    </section>
  );
}

function DayLink({ weekday }: { weekday: Weekday }) {
  const { day, seconds } = useDayPlan(weekday);
  return (
    <Link href={`/day/${weekday}`} className="glass-card flex min-h-16 items-center justify-between gap-2 rounded-2xl p-3.5 transition-all hover:border-white/20 active:scale-[0.99]">
      <span className="min-w-0">
        <span className="block font-semibold text-text">{DAY_NAMES[weekday]}</span>
        <span className="block truncate text-sm text-muted">
          {isEmptyDay(day) ? dayTitle(day) : `${dayTitle(day)} · ${formatMinutes(seconds)}`}
        </span>
      </span>
      <ChevronRight aria-hidden className="shrink-0 text-muted" />
    </Link>
  );
}

export default function HomePage() {
  const hydrated = useHydrated();
  const today = useToday();
  const sessions = useHistory((s) => s.sessions);

  if (!hydrated || !today) {
    return (
      <Page>
        <PageHeader title="Kuch" />
        <div className="space-y-4 px-4 lg:grid lg:grid-cols-[1.25fr_1fr] lg:gap-6 lg:space-y-0">
          <Skeleton className="h-96" />
          <Skeleton className="h-72" />
        </div>
      </Page>
    );
  }

  const wd = today.weekday;
  const doneToday = isWorkoutWeekday(wd) && sessions.some((s) => s.completed && s.weekday === wd && mondayOf(s.date) === mondayOf(today.date));

  return (
    <Page>
      <PageHeader title="Kuch" subtitle={`${DAY_NAMES[wd]}, ${formatDate(today.date)}`} />
      <div className="space-y-4 px-4 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <ResumeCard />
          <WeekStrip today={today.date} sessions={sessions} />
          {isWorkoutWeekday(wd) ? <TodayWorkout weekday={wd} doneToday={doneToday} /> : <RestDay today={today.date} />}
        </div>
        <div className="space-y-4">
          <ProgressionHints />
          <DayPicker />
          <p className="flex items-center justify-center gap-2 pb-2 text-xs text-muted lg:hidden">
            <Clock aria-hidden size={14} /> Kun Toshkent vaqti bo&apos;yicha aniqlanadi
          </p>
        </div>
      </div>
    </Page>
  );
}
