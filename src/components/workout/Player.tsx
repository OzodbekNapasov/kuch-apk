"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Info, Pause, Play, SkipBack, SkipForward, Square } from "lucide-react";
import type { Block, Exercise, Prescription, Step } from "@/data/types";
import {
  currentDuration,
  progressPercent,
  sessionElapsed,
  nextWorkIndex,
  stepRemaining,
  trisetExercises,
  trisetGroup,
  type PlayerState,
} from "@/engine/player";
import { defaultReps, lastResult } from "@/engine/stats";
import { speak } from "@/lib/audio";
import { formatClock } from "@/lib/date";
import { blockKindLabel, prescriptionLabel, setLabel, sideName, sideWord, stepContext } from "@/lib/format";
import { useWakeLock } from "@/lib/wakeLock";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { useLookup } from "@/store/program";
import { useSettings } from "@/store/settings";
import { ExerciseAnimation } from "../ExerciseAnimation";
import { TechniqueDetails } from "../ExerciseCard";
import { RatingButtons } from "../RatingButtons";
import { VideoButton } from "../VideoButton";
import { Button, ConfirmDialog, Modal, Stepper } from "../ui";
import { CircleTimer, useNow } from "./CircleTimer";
import { useTicker } from "./useTicker";

type Work = Extract<Step, { kind: "work" }>;

/** Dam paytidagi eslatma: aylanish damida — joriy blok, blok damida — keyingi blok eslatmasi. */
function restNote(step: Extract<Step, { kind: "rest" }>, blocks: Block[]): string | undefined {
  const i = blocks.findIndex((b) => b.id === step.blockId);
  if (i < 0) return undefined;
  return step.reason === "round" ? blocks[i].note : blocks[i + 1]?.note;
}

function Elapsed({ player }: { player: PlayerState }) {
  const now = useNow(1000, player.status === "running");
  return (
    <span className="tabular text-2xl font-black text-text drop-shadow-sm short:text-xl lowh:text-xl" aria-label="Umumiy o'tgan vaqt">
      {formatClock(sessionElapsed(player, now))}
    </span>
  );
}

/** Keyingi ish qadami haqida: nechanchi set/aylana, trisetda — aylanadagi barcha mashqlar. */
interface UpNext {
  p: Prescription;
  setText?: string;
  blockTitle?: string;
  /** Trisetda shu aylananing barcha mashqlari (bitta oynada bajariladi) */
  triset?: Prescription[];
}

function upNextFor(player: PlayerState, lookup: ReturnType<typeof useLookup>): UpNext | undefined {
  const i = nextWorkIndex(player);
  if (i == null) return undefined;
  const st = player.steps[i] as Work;
  const block = player.blocks.find((b) => b.id === st.blockId);
  const ex = lookup(st.p.exerciseId);
  return {
    p: st.p,
    setText: block ? setLabel(st, block, ex) : undefined,
    blockTitle: block ? blockKindLabel(block) : undefined,
    triset: trisetExercises(player, i),
  };
}

function SetBadge({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p className="shrink-0 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-right text-sm font-bold leading-tight text-accent-text">
      {text.split(" · ").map((part) => (
        <span key={part} className="block">
          {part}
        </span>
      ))}
    </p>
  );
}

/** Dam paytida keyingi trisetning hamma mashqi: video, nom va takror bir ko'rinishda. */
function TrisetNextCard({ next, items, title }: { next: UpNext; items: Prescription[]; title: string }) {
  const lookup = useLookup();
  return (
    <div className="glass-card rounded-3xl p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{title}:</p>
          <p className="mt-0.5 text-lg font-bold leading-tight text-text">{next.blockTitle}</p>
        </div>
        <SetBadge text={next.setText} />
      </div>
      <ol className="mt-3 space-y-2.5 short:mt-2 short:space-y-1.5">
        {items.map((p, i) => {
          const ex = lookup(p.exerciseId);
          if (!ex) return null;
          return (
            <li key={`${p.exerciseId}-${i}`} className="flex items-center gap-3">
              <div className="w-32 shrink-0 short:hidden sm:w-44">
                <ExerciseAnimation exercise={ex} eager aspect="aspect-video" className="rounded-2xl!" />
              </div>
              <div className="flex min-w-0 gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-extrabold text-accent-ink">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-base font-bold leading-snug text-text">{ex.nameUz}</p>
                  <p className="mt-0.5 text-base font-bold text-accent-text">{prescriptionLabel(p, ex)}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function NextCard({ next, title = "Keyingi" }: { next?: UpNext; title?: string }) {
  const lookup = useLookup();
  const p = next?.p;
  const ex = p ? lookup(p.exerciseId) : undefined;
  if (!next || !p || !ex) return null;
  if (next.triset) return <TrisetNextCard next={next} items={next.triset} title={title} />;
  return (
    <div className="glass-card rounded-3xl p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            {title}
            {p.focus ? ` · ${p.focus}` : ""}:
          </p>
          <p className="mt-0.5 text-lg font-bold leading-tight text-text">{ex.nameUz}</p>
          <p className="mt-1 text-base font-bold text-accent-text">{prescriptionLabel(p, ex)}</p>
        </div>
        <SetBadge text={next.setText} />
      </div>
      {/* Dam paytida keyingi mashq texnikasini ko'rib olish uchun — kartaning to'liq kengligida */}
      <div className="mt-3 short:hidden">
        <ExerciseAnimation exercise={ex} eager aspect="aspect-video" />
      </div>
    </div>
  );
}

function TimedView({
  player,
  title,
  tone,
  next,
  nextTitle,
  showAdjust,
  note,
}: {
  player: PlayerState;
  title: string;
  tone?: "accent" | "warn";
  next?: UpNext;
  nextTitle?: string;
  showAdjust?: boolean;
  note?: string;
}) {
  const dispatch = useActive((s) => s.dispatch);
  const total = currentDuration(player) ?? 0;
  return (
    <div className="grid w-full gap-5 landscape:grid-cols-2 landscape:items-center lg:gap-10">
      <div>
        <h2 className="mb-4 text-center text-2xl font-black tracking-tight text-text short:mb-1 short:text-xl lowh:mb-2 lowh:text-xl">
          {title}
        </h2>
        <CircleTimer
          total={total}
          running={player.status === "running"}
          remainingAt={(now) => stepRemaining(player, now) ?? 0}
          label={player.status === "paused" ? "Pauza" : "qoldi"}
          tone={tone}
          compact={!!note}
        />
      </div>
      <div className="space-y-3.5">
        {showAdjust && (
          <div className="grid grid-cols-3 gap-2">
            <Button size="lg" onClick={() => dispatch({ type: "adjust", delta: -15, now: Date.now() })} aria-label="Damni 15 soniya qisqartirish">
              −15 s
            </Button>
            <Button size="lg" onClick={() => dispatch({ type: "adjust", delta: 15, now: Date.now() })} aria-label="Damni 15 soniya uzaytirish">
              +15 s
            </Button>
            <Button size="lg" onClick={() => dispatch({ type: "next", now: Date.now() })}>
              O&apos;tkazish
            </Button>
          </div>
        )}
        <NextCard next={next} title={nextTitle} />
        {note && (
          <p className="flex gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-warn backdrop-blur-md short:hidden lowh:hidden" role="note">
            <Info aria-hidden className="mt-0.5 shrink-0" size={18} />
            <span className="line-clamp-3 leading-relaxed">{note}</span>
          </p>
        )}
      </div>
    </div>
  );
}

function ExerciseHeader({ ex, step, last, compact }: { ex: Exercise; step: Work; last?: number; compact?: boolean }) {
  const unit = ex.measure === "time" ? " s" : "";
  return (
    <div className={compact ? "text-left" : "text-center space-y-1"}>
      {step.p.focus && (
        <span className="inline-block rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
          {step.p.focus}
        </span>
      )}
      <h2 className={`${compact ? "text-xl" : "text-2xl sm:text-3xl short:text-xl lowh:text-xl"} font-black leading-tight text-text`}>
        {ex.nameUz}
      </h2>
      <p className="text-xl font-bold text-accent-text short:text-lg lowh:text-lg drop-shadow-sm">
        {prescriptionLabel(step.p, ex, false)}
        {ex.perSide && !step.side ? ` · ${sideWord(ex)}` : ""}
        {step.side ? ` · ${sideName(step.side, ex)}` : ""}
      </p>
      {last != null && (
        <p className="text-sm font-medium text-muted short:text-xs">
          O&apos;tgan safar: <span className="font-bold text-text">{last}{unit}</span>
        </p>
      )}
    </div>
  );
}

/** Yagona oddiy mashq ko'rinishi (katta animatsiya bilan) */
function RepsWork({ player, step, ex }: { player: PlayerState; step: Work; ex: Exercise }) {
  const dispatch = useActive((s) => s.dispatch);
  const sessions = useHistory((s) => s.sessions);
  const index = player.currentStepIndex;
  const main = ex.category === "main";
  const last = main ? lastResult(ex.id, sessions, step.round, step.side, player.id) : undefined;
  const logged = player.logs[index]?.reps;
  const [value, setValue] = useState(() => logged ?? defaultReps(step.p, last));
  const [info, setInfo] = useState(false);

  return (
    <div className="grid w-full gap-5 landscape:grid-cols-2 landscape:items-center lg:gap-10">
      {/* Katta animatsiya ramkasi */}
      <div className="relative w-full max-w-xl mx-auto">
        <ExerciseAnimation exercise={ex} eager aspect="aspect-[4/3]" className="w-full" />
        <button
          type="button"
          onClick={() => setInfo(true)}
          aria-label="Texnika va video"
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-black/60 text-white backdrop-blur-md shadow-lg transition hover:bg-black/80 active:scale-95"
        >
          <Info aria-hidden size={20} />
        </button>
      </div>

      <div className="space-y-5 short:space-y-3 lowh:space-y-3">
        <ExerciseHeader ex={ex} step={step} last={last} />
        <div className="glass-card rounded-3xl p-4">
          <Stepper label="Qaytarishlar" value={value} onChange={setValue} min={0} max={200} size="xl" />
        </div>
        <Button
          variant="primary"
          size="xl"
          className="w-full text-2xl font-bold py-5 shadow-[0_0_24px_rgba(34,197,94,0.35)]"
          onClick={() => dispatch({ type: "next", now: Date.now(), value })}
        >
          Bajardim
        </Button>
        <RatingButtons exerciseId={ex.id} name={ex.nameUz} />
      </div>

      <Modal open={info} onClose={() => setInfo(false)} title={ex.nameUz}>
        <TechniqueDetails exercise={ex} />
        <div className="mt-4">
          <VideoButton exercise={ex} compact />
        </div>
      </Modal>
    </div>
  );
}

/** Vaqtli mashq ko'rinishi (katta animatsiya + aylana taymer) */
function TimeWork({ player, step, ex }: { player: PlayerState; step: Work; ex: Exercise }) {
  const sessions = useHistory((s) => s.sessions);
  const last = ex.category === "main" ? lastResult(ex.id, sessions, step.round, step.side, player.id) : undefined;
  const total = currentDuration(player) ?? 0;
  return (
    <div className="grid w-full gap-6 landscape:grid-cols-2 landscape:items-center lg:gap-10">
      <div className="space-y-3">
        <div className="w-full max-w-md mx-auto">
          <ExerciseAnimation exercise={ex} eager aspect="aspect-[4/3]" className="w-full" />
        </div>
        <ExerciseHeader ex={ex} step={step} last={last} />
      </div>
      <div className="flex flex-col items-center justify-center gap-4">
        <CircleTimer
          total={total}
          running={player.status === "running"}
          remainingAt={(now) => stepRemaining(player, now) ?? 0}
          label={player.status === "paused" ? "Pauza" : "qoldi"}
        />
        <div className="w-full max-w-md">
          <RatingButtons exerciseId={ex.id} name={ex.nameUz} />
        </div>
      </div>
    </div>
  );
}

/**
 * Trisetlarni bir oynada ko'rsatish (barcha mashqlari bir joyda).
 * Har bir mashqdan keyin "Keyingi" bosish shart emas — oxirida bitta bosish bilan set to'liq tugaydi!
 */
function TrisetWork({
  player,
  block,
  round,
  group,
  onFinishRound,
  values,
  onChange,
}: {
  player: PlayerState;
  block: Block;
  round: number;
  group: number[];
  onFinishRound: () => void;
  values: Record<number, number>;
  onChange: (index: number, value: number) => void;
}) {
  const lookup = useLookup();
  const [activeModalEx, setActiveModalEx] = useState<Exercise | null>(null);
  const items = group.map((index) => ({ step: player.steps[index] as Work, index }));

  return (
    <div className="w-full space-y-6">
      {/* Sarlavha qismi */}
      <div className="text-center space-y-1.5">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-400 backdrop-blur-md shadow-[0_0_12px_rgba(34,197,94,0.2)]">
          Triset · {round}-aylana (Jami {block.rounds} ta)
        </span>
        <h2 className="text-2xl font-black text-text sm:text-3xl">{block.title}</h2>
        <p className="text-sm text-muted max-w-md mx-auto">
          Mashqlarni ketma-ket bajaring. Tayyor bo&apos;lgach, bitta tugma bilan dam olishga o&apos;ting.
        </p>
      </div>

      {/* Mashqlar ro'yxati (Katta animatsiyalar bilan) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map(({ step: st, index: idx }, i) => {
          const ex = lookup(st.p.exerciseId);
          if (!ex) return null;
          const val = values[idx] ?? 0;
          const timed = player.targets[idx] != null;
          return (
            <div
              key={idx}
              className="glass-card relative flex flex-col justify-between rounded-3xl p-4.5 transition-all duration-300 hover:border-white/20"
            >
              {/* Yuqori raqam va texnika */}
              <div className="mb-3 flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-ink font-extrabold text-sm shadow-[0_0_12px_rgba(34,197,94,0.35)]">
                  {i + 1}
                </span>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-accent-text tabular">
                  {prescriptionLabel(st.p, ex, false)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModalEx(ex)}
                  aria-label="Texnika ko'rish"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-muted hover:text-text transition"
                >
                  <Info size={16} />
                </button>
              </div>

              {/* Katta tiniq animatsiya */}
              <div className="relative mb-3.5 w-full">
                <ExerciseAnimation exercise={ex} eager aspect="aspect-[4/3]" className="w-full" />
              </div>

              {/* Nomi */}
              <div className="mb-4 text-center">
                <h3 className="text-lg font-bold leading-snug text-text">
                  {ex.nameUz}
                  {st.side ? ` · ${sideName(st.side, ex)}` : ""}
                </h3>
                <p className="text-xs text-muted mt-0.5">{ex.muscles.join(" · ")}</p>
                <div className="mt-2 flex justify-center">
                  <RatingButtons exerciseId={ex.id} name={ex.nameUz} compact />
                </div>
              </div>

              {/* Qaytarish soni boshqaruvi */}
              <div className="mt-auto pt-3 border-t border-white/10">
                <Stepper
                  label={`${ex.nameUz} ${timed ? "soniya" : "qaytarishlar"}`}
                  value={val}
                  onChange={(newVal) => onChange(idx, newVal)}
                  min={0}
                  max={timed ? 600 : 200}
                  step={timed ? 5 : 1}
                  suffix={timed ? "s" : undefined}
                  size="md"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Barcha trisetni bitta tugma bilan tugatish */}
      <div className="pt-2">
        <Button
          variant="primary"
          size="xl"
          className="w-full text-xl sm:text-2xl font-bold py-5 shadow-[0_0_32px_rgba(34,197,94,0.4)]"
          onClick={onFinishRound}
        >
          <CheckCircle2 size={24} className="mr-1" /> Trisetni tugatdim (Dam olishga o&apos;tish)
        </Button>
      </div>

      {activeModalEx && (
        <Modal open={true} onClose={() => setActiveModalEx(null)} title={activeModalEx.nameUz}>
          <TechniqueDetails exercise={activeModalEx} />
          <div className="mt-4">
            <VideoButton exercise={activeModalEx} compact />
          </div>
        </Modal>
      )}
    </div>
  );
}

function Controls({ player, onCustomNext }: { player: PlayerState; onCustomNext?: () => void }) {
  const dispatch = useActive((s) => s.dispatch);
  const [confirm, setConfirm] = useState(false);
  const running = player.status === "running";
  const btn =
    "glass-card flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-semibold active:scale-95 lowh:min-h-14 short:min-h-14 short:flex-row short:gap-2 lg:min-h-14 lg:flex-row lg:gap-2 lg:text-base transition";
  return (
    <>
      <nav aria-label="Mashg'ulot boshqaruvi" className="grid grid-cols-4 gap-2.5">
        <button
          type="button"
          className={`${btn} disabled:opacity-30`}
          disabled={(trisetGroup(player)?.[0] ?? player.currentStepIndex) === 0}
          onClick={() => dispatch({ type: "prev", now: Date.now() })}
        >
          <SkipBack aria-hidden size={22} /> Oldingi
        </button>
        <button
          type="button"
          className={`${btn} ${running ? "" : "glass-btn-accent text-white"}`}
          onClick={() => dispatch({ type: running ? "pause" : "resume", now: Date.now() })}
        >
          {running ? <Pause aria-hidden size={22} /> : <Play aria-hidden size={22} />}
          {running ? "Pauza" : "Davom"}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => (onCustomNext ? onCustomNext() : dispatch({ type: "next", now: Date.now() }))}
        >
          <SkipForward aria-hidden size={22} /> Keyingi
        </button>
        <button
          type="button"
          className={`${btn} border-red-500/30 bg-red-500/15 text-red-300 hover:bg-red-500/25`}
          onClick={() => setConfirm(true)}
        >
          <Square aria-hidden size={20} /> Tugatish
        </button>
      </nav>
      <ConfirmDialog
        open={confirm}
        title="Mashg'ulot tugatilsinmi?"
        message="Bajarilgan barcha setlar jurnalda saqlanadi va xulosada ko'rsatiladi."
        confirmLabel="Tugatish"
        cancelLabel="Davom etish"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          dispatch({ type: "finish", now: Date.now() });
        }}
      />
    </>
  );
}

/** Ovozli e'lon: keyingi mashq nomi (faqat o'zbek ovozi bo'lsa). */
function useAnnounce(player: PlayerState) {
  const lookup = useLookup();
  const step = player.steps[player.currentStepIndex];
  const idx = player.currentStepIndex;
  useEffect(() => {
    const { voice, volume } = useSettings.getState().settings;
    if (!voice || !step) return;
    const next = step.kind === "transition" || step.kind === "prepare" || step.kind === "rest" ? step.next : undefined;
    const ex = next ? lookup(next.exerciseId) : undefined;
    if (ex) speak(`Keyingi: ${ex.nameUz}`, volume);
    // faqat qadam almashganda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);
}

export function Player({ player }: { player: PlayerState }) {
  useTicker();
  useWakeLock(player.status === "running" || player.status === "paused");
  useAnnounce(player);
  const lookup = useLookup();
  const dispatch = useActive((s) => s.dispatch);
  const sessions = useHistory((s) => s.sessions);
  const blocks = player.blocks;
  const step = player.steps[player.currentStepIndex];
  const pct = progressPercent(player);

  // Triset ishi bo'lsa — aylanadagi barcha mashqlar bir oynada (bitta tugma bilan yakunlanadi).
  const group = trisetGroup(player);
  const trisetBlock = group && step.kind === "work" ? blocks.find((b) => b.id === step.blockId) : undefined;
  const groupKey = group ? `${player.id}:${group[0]}` : "";

  // Foydalanuvchi o'zgartirgan qiymatlar faqat shu aylana uchun amal qiladi (boshqa aylanada — standart qiymatlar).
  const [edits, setEdits] = useState<{ key: string; values: Record<number, number> }>({ key: "", values: {} });
  const trisetValues: Record<number, number> = {};
  group?.forEach((i) => {
    const st = player.steps[i] as Work;
    const ex = lookup(st.p.exerciseId);
    const logged = player.logs[i];
    const last = ex?.category === "main" ? lastResult(st.p.exerciseId, sessions, st.round, st.side, player.id) : undefined;
    trisetValues[i] =
      player.targets[i] != null ? (logged?.seconds ?? player.targets[i]) : (logged?.reps ?? defaultReps(st.p, last));
  });
  if (edits.key === groupKey) Object.assign(trisetValues, edits.values);
  const setTrisetValue = (index: number, value: number) =>
    setEdits((prev) => ({ key: groupKey, values: { ...(prev.key === groupKey ? prev.values : {}), [index]: value } }));
  const finishTrisetRound = () => dispatch({ type: "batch_next", now: Date.now(), logs: trisetValues });

  const upNext = step.kind === "prepare" || step.kind === "transition" || step.kind === "rest" ? upNextFor(player, lookup) : undefined;

  let body: React.ReactNode = null;
  if (step.kind === "prepare") {
    body = <TimedView player={player} title="Tayyorlaning" next={upNext} nextTitle="Boshlanadi" />;
  } else if (step.kind === "transition") {
    body = <TimedView player={player} title="Keyingi mashqqa o'ting" next={upNext} nextTitle="Keyingi mashq" />;
  } else if (step.kind === "rest") {
    body = (
      <TimedView
        player={player}
        title={step.reason === "block" ? "Blok tugadi — dam oling" : "Dam olish"}
        tone="warn"
        next={upNext}
        showAdjust
        note={restNote(step, blocks)}
      />
    );
  } else if (group && trisetBlock && step.kind === "work") {
    body = (
      <TrisetWork
        player={player}
        block={trisetBlock}
        round={step.round}
        group={group}
        onFinishRound={finishTrisetRound}
        values={trisetValues}
        onChange={setTrisetValue}
      />
    );
  } else if (step.kind === "work") {
    const ex = lookup(step.p.exerciseId);
    if (ex) {
      body =
        player.targets[player.currentStepIndex] != null ? (
          <TimeWork key={player.currentStepIndex} player={player} step={step} ex={ex} />
        ) : (
          <RepsWork key={player.currentStepIndex} player={player} step={step} ex={ex} />
        );
    }
  }

  return (
    <div className="safe-top safe-bottom mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 lg:max-w-none lg:px-8">
      <header className="pt-4 short:pt-1 lowh:pt-2 lg:pt-6">
        <div className="flex items-center justify-between gap-3">
          <Elapsed player={player} />
          <span className="truncate text-right text-sm font-semibold text-muted/80">{player.title}</span>
        </div>
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08] backdrop-blur-md short:mt-1 short:h-2"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Mashg'ulot progressi"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300 shadow-[0_0_12px_rgba(34,197,94,0.5)]"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2.5 text-center text-lg font-bold text-text short:mt-1 short:text-base lowh:mt-1 lowh:text-base lg:text-xl">
          {stepContext(step, blocks)}
        </p>
        {player.status === "paused" && (
          <p className="mt-1 text-center font-bold text-warn drop-shadow-sm" role="status">
            Pauza
          </p>
        )}
      </header>
      <main className="flex flex-1 items-center py-5 short:py-2 lowh:py-2 lg:py-8">{body}</main>
      <footer className="pb-4 short:pb-2 lg:pb-6">
        <Controls player={player} onCustomNext={group ? finishTrisetRound : undefined} />
      </footer>
    </div>
  );
}
