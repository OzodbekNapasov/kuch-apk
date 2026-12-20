"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronRight, Clock, Moon, Play, TrendingUp } from "lucide-react";
import { WEEKDAYS, dayTitle, isEmptyDay, type Weekday } from "@/data/types";
import { DayOverview } from "@/components/DayOverview";
import { MuscleMap } from "@/components/MuscleMap";
import { WeekStrip } from "@/components/WeekStrip";
import { Button, Card, ConfirmDialog, IosIconBadge, IosSectionHeader, Page, PageHeader, Skeleton } from "@/components/ui";
import { dayMuscleHeat } from "@/engine/muscles";
import { progressionList } from "@/engine/progression";
import { progressPercent } from "@/engine/player";
import { unlockAudio } from "@/lib/audio";
import { DAY_NAMES, DAY_SHORT, formatDate, isWorkoutWeekday, mondayOf, nextWorkoutDay } from "@/lib/date";
import { formatMinutes } from "@/lib/format";
import { useDayPlan, useStartWorkout, useToday } from "@/lib/useWorkout";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup, useProgram } from "@/store/program";

function StartButton({ weekday, label = "Boshlash" }: { weekday: Weekday; label?: string }) {
  const start = useStartWorkout();
  const router = useRouter();
  const activePlayer = useActive((s) => s.player);
  const hasActive = activePlayer != null;
  const isFinished = activePlayer?.status === "finished";
  const [confirm, setConfirm] = useState(false);
  const go = () => {
    setConfirm(false);
    if (start(weekday)) router.push("/workout");
  };
  return (
    <>
      <Button variant="primary" size="xl" pill className="w-full" onClick={() => (hasActive ? setConfirm(true) : go())}>
        <Play aria-hidden fill="currentColor" size={20} /> {label}
      </Button>
      <ConfirmDialog
        open={confirm}
        title="Yangi mashg'ulot boshlansinmi?"
        message={
          isFinished
            ? "Yakunlangan mashg'ulot xulosasi hali ochiq (natijalar tarixga saqlangan). Yangisini boshlasangiz, xulosa oynasi yopiladi."
            : "Tugallanmagan mashg'ulot bor. Yangisini boshlasangiz, u saqlanmasdan o'chadi."
        }
        confirmLabel="Boshlash"
        danger={!isFinished}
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
    <Card className="border-[#30d158]/35">
      <p className="text-[13px] font-semibold text-[#30d158]">
        {finished ? "Yakunlangan mashg'ulot (tarixga saqlangan)" : "Tugallanmagan mashg'ulot"}
      </p>
      <h2 className="mt-1 text-[19px] font-bold tracking-[-0.015em] text-text">{player.title}</h2>
      <p className="mt-0.5 text-[14px] text-muted tabular">
        {formatDate(player.date)} · {progressPercent(player)}% bajarildi
      </p>
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        {finished ? (
          <Button pill className="whitespace-nowrap px-3 text-[14px] sm:text-[15px]" onClick={clear}>Yopish</Button>
        ) : (
          <Button pill className="whitespace-nowrap px-3 text-[14px] sm:text-[15px]" onClick={() => setConfirm(true)}>Bekor qilish</Button>
        )}
        <Button variant="primary" pill className="whitespace-nowrap px-3 text-[14px] sm:text-[15px]" onClick={resume}>
          {!finished && <Play aria-hidden fill="currentColor" size={15} className="shrink-0" />}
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
  const lookup = useLookup();
  const heat = useMemo(() => dayMuscleHeat(day, lookup), [day, lookup]);
  return (
    <Card>
      <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#30d158]">Bugungi mashg&apos;ulot</p>
      <h2 className="mt-1 text-[24px] font-bold leading-tight tracking-[-0.02em] text-text">{dayTitle(day)}</h2>
      <p className="mb-4 mt-0.5 text-[14px] text-muted">
        {DAY_NAMES[weekday]}
        {!isEmptyDay(day) && ` · taxminan ${formatMinutes(seconds).replace("~", "")}`}
      </p>
      {!isEmptyDay(day) && (
        <div className="mb-3.5">
          <MuscleMap heat={heat} compact title="Bugungi faol muskullar" />
        </div>
      )}
      <DayOverview day={day} />
      <div className="mt-4">
        {isEmptyDay(day) ? (
          <p className="rounded-[14px] bg-[#2c2c2e] p-4 text-center text-[14px] text-muted">
            Bu kun uchun mashqlar hali kiritilmagan.
          </p>
        ) : doneToday ? (
          <>
            <p className="mb-3 rounded-[14px] bg-[#30d158]/16 p-3 text-center text-[15px] font-semibold text-[#30d158]">
              Bugungi mashg&apos;ulot bajarildi!
            </p>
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
        <IosIconBadge tone="indigo">
          <Moon size={16} strokeWidth={2.2} />
        </IosIconBadge>
        <h2 className="text-[19px] font-bold leading-snug tracking-[-0.015em] text-text">
          Bugun dam — mushaklar dam olishda o&apos;sadi
        </h2>
      </div>
      <p className="mt-3 text-[14px] text-muted">
        Keyingi mashg&apos;ulot: <span className="font-semibold text-text">{DAY_NAMES[next.weekday]}</span>, {formatDate(next.date)}
      </p>
      <Link
        href={`/day/${next.weekday}`}
        className="ios-press mt-3 flex items-center justify-between rounded-[14px] bg-[#2c2c2e] px-3.5 py-3 hover:bg-[#3a3a3c]"
      >
        <span>
          <span className="block text-[15px] font-semibold text-text">{dayTitle(day)}</span>
          {!isEmptyDay(day) && <span className="text-[13px] text-muted">{formatMinutes(seconds)}</span>}
        </span>
        <ChevronRight aria-hidden size={18} className="text-muted" />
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
    <Card className="border-[#ff9f0a]/30">
      <div className="flex items-center gap-2.5">
        <IosIconBadge tone="orange">
          <TrendingUp size={16} strokeWidth={2.2} />
        </IosIconBadge>
        <h2 className="text-[15px] font-semibold text-[#ff9f0a]">Bu hafta qiyinlashtirish kerak bo&apos;lgan mashqlar</h2>
      </div>
      <ul className="mt-2.5 divide-y-[0.5px] divide-border">
        {items.map((it) => (
          <li key={it.exerciseId}>
            <Link
              href={`/day/${it.weekday}`}
              className="flex min-h-11 items-center justify-between gap-2 py-1 text-[15px] transition-colors hover:text-[#30d158]"
            >
              <span className="text-text">{lookup(it.exerciseId)?.nameUz ?? it.exerciseId}</span>
              <span className="flex items-center gap-1 text-[13px] text-muted">
                {DAY_NAMES[it.weekday]}
                <ChevronRight aria-hidden size={15} className="text-muted/70" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
        Tushishni 3–4 soniyaga sekinlashtiring, qalinroq rezina qo&apos;shing yoki aylanish qo&apos;shing.
      </p>
    </Card>
  );
}

function DayPicker() {
  return (
    <section aria-labelledby="pick">
      <IosSectionHeader>
        <span id="pick">Boshqa kunni tanlash</span>
      </IosSectionHeader>
      <div className="ios-card overflow-hidden rounded-[20px] divide-y-[0.5px] divide-border">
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
    <Link
      href={`/day/${weekday}`}
      className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] active:bg-white/[0.08]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#2c2c2e] text-[12px] font-semibold text-[#30d158]">
          {DAY_SHORT[weekday]}
        </span>
        <span className="min-w-0">
          <span className="block text-[16px] font-semibold leading-snug text-text">{DAY_NAMES[weekday]}</span>
          <span className="block truncate text-[13px] text-muted">
            {isEmptyDay(day) ? dayTitle(day) : `${dayTitle(day)} · ${formatMinutes(seconds)}`}
          </span>
        </span>
      </div>
      <ChevronRight aria-hidden size={18} className="shrink-0 text-muted/70" />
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
      <div className="space-y-4 px-4 pb-6 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <ResumeCard />
          <WeekStrip today={today.date} sessions={sessions} />
          {isWorkoutWeekday(wd) ? <TodayWorkout weekday={wd} doneToday={doneToday} /> : <RestDay today={today.date} />}
        </div>
        <div className="space-y-4">
          <ProgressionHints />
          <DayPicker />
          <p className="flex items-center justify-center gap-1.5 pb-2 text-[12px] text-muted lg:hidden">
            <Clock aria-hidden size={13} /> Kun Toshkent vaqti bo&apos;yicha aniqlanadi
          </p>
        </div>
      </div>
    </Page>
  );
}
