"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, Pause, Play, RotateCcw, SkipBack, SkipForward, Square } from "lucide-react";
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
import { VIBRATION } from "@/engine/signals";
import { defaultReps, lastResult } from "@/engine/stats";
import { playCountdown, playSignal, speak, unlockAudio } from "@/lib/audio";
import { formatClock } from "@/lib/date";
import { blockKindLabel, prescriptionLabel, setLabel, sideName, sideWord, stepContext } from "@/lib/format";
import { buzz, tapHaptic } from "@/lib/haptics";
import { nativeStartRestTimer, nativeStopRestTimer, subscribeBackButton, subscribeRestActions } from "@/lib/native";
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
import { useSpaceConfirm } from "./useSpaceConfirm";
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
    <span className="tabular text-[17px] font-bold tracking-tight text-text sm:text-[18px]" aria-label="Umumiy o'tgan vaqt">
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
    <p className="shrink-0 rounded-[12px] bg-[#30d158]/16 px-2.5 py-1 text-right text-[12.5px] font-semibold leading-tight text-[#30d158]">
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
    <div className="ios-card rounded-[20px] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted">{title}</p>
          <p className="mt-0.5 text-[18px] font-bold leading-snug text-text">{next.blockTitle}</p>
        </div>
        <SetBadge text={next.setText} />
      </div>
      <ol className="mt-3 space-y-2.5 short:mt-1.5 short:space-y-1.5">
        {items.map((p, i) => {
          const ex = lookup(p.exerciseId);
          if (!ex) return null;
          return (
            <li key={`${p.exerciseId}-${i}`} className="flex items-center gap-3">
              <div className="w-28 shrink-0 short:hidden sm:w-36">
                <ExerciseAnimation exercise={ex} eager autoplay aspect="aspect-video" className="rounded-[12px]!" />
              </div>
              <div className="flex min-w-0 gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#30d158] text-[12.5px] font-bold text-black">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-text sm:text-[15px]">{ex.nameUz}</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#30d158] tabular">{prescriptionLabel(p, ex)}</p>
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
    <div className="ios-card rounded-[20px] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted">
            {title}
            {p.focus ? ` · ${p.focus}` : ""}
          </p>
          <p className="mt-0.5 text-[18px] font-bold leading-snug text-text">{ex.nameUz}</p>
          <p className="mt-0.5 text-[15px] font-semibold text-[#30d158] tabular">{prescriptionLabel(p, ex)}</p>
        </div>
        <SetBadge text={next.setText} />
      </div>
      {/* Dam paytida keyingi mashq texnikasini ko'rib olish uchun — ekran balandligidan oshib ketmasin */}
      <div className="mx-auto mt-3 max-w-[min(100%,calc(36vh*16/9))] short:hidden">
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
        <h2 className="mb-4 text-center text-[24px] font-bold tracking-[-0.02em] text-text short:mb-1 short:text-xl lowh:mb-2 lowh:text-xl">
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
          <div className="grid grid-cols-3 gap-1.5 rounded-full border-[0.5px] border-white/[0.10] bg-[#1c1c1e] p-1 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.08)]">
            <button
              type="button"
              onClick={() => dispatch({ type: "adjust", delta: -15, now: Date.now() })}
              aria-label="Damni 15 soniya qisqartirish"
              className="ios-press min-h-[42px] rounded-full bg-[#2c2c2e] text-[15px] font-semibold text-white hover:bg-[#3a3a3c] tabular"
            >
              −15 s
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "adjust", delta: 15, now: Date.now() })}
              aria-label="Damni 15 soniya uzaytirish"
              className="ios-press min-h-[42px] rounded-full bg-[#2c2c2e] text-[15px] font-semibold text-white hover:bg-[#3a3a3c] tabular"
            >
              +15 s
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "next", now: Date.now() })}
              className="ios-press min-h-[42px] rounded-full bg-[#0a84ff]/18 text-[15px] font-semibold text-[#0a84ff] hover:bg-[#0a84ff]/26"
            >
              O&apos;tkazish
            </button>
          </div>
        )}
        <NextCard next={next} title={nextTitle} />
        {note && (
          <p className="flex gap-2.5 rounded-[16px] bg-[#ff9f0a]/14 p-3.5 text-[14px] text-[#ff9f0a] short:hidden lowh:hidden" role="note">
            <Info aria-hidden className="mt-0.5 shrink-0" size={17} />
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
    <div className={compact ? "text-left" : "space-y-1 text-center"}>
      {step.p.focus && (
        <span className="inline-block rounded-full bg-[#30d158]/16 px-2.5 py-0.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#30d158]">
          {step.p.focus}
        </span>
      )}
      <h2 className={`${compact ? "text-xl" : "text-2xl sm:text-[28px] short:text-xl lowh:text-xl"} font-bold leading-tight tracking-[-0.02em] text-text`}>
        {ex.nameUz}
      </h2>
      <p className="text-[19px] font-semibold text-[#30d158] short:text-lg lowh:text-lg tabular">
        {prescriptionLabel(step.p, ex, false)}
        {ex.perSide && !step.side ? ` · ${sideWord(ex)}` : ""}
        {step.side ? ` · ${sideName(step.side, ex)}` : ""}
      </p>
      {last != null && (
        <p className="text-[14px] text-muted short:text-xs">
          O&apos;tgan safar: <span className="font-semibold text-text tabular">{last}{unit}</span>
        </p>
      )}
    </div>
  );
}

/** Yagona oddiy mashq ko'rinishi (katta animatsiya bilan, pastda qotirilgan Bajardim tugmasi Player tomonidan beriladi) */
function RepsWork({
  player,
  step,
  ex,
  value,
  onChange,
}: {
  player: PlayerState;
  step: Work;
  ex: Exercise;
  value: number;
  onChange: (v: number) => void;
}) {
  const sessions = useHistory((s) => s.sessions);
  const main = ex.category === "main";
  const last = main ? lastResult(ex.id, sessions, step.round, step.side, player.id) : undefined;
  const [info, setInfo] = useState(false);

  return (
    <div className="grid w-full gap-4 landscape:grid-cols-2 landscape:items-center lg:gap-8">
      {/* Katta animatsiya ramkasi — ekran balandligiga mos */}
      <div className="relative mx-auto w-full max-w-[min(100%,calc(54vh*16/9))]">
        <ExerciseAnimation exercise={ex} eager autoplay controls cue={ex.cues[0]} aspect="aspect-video" className="w-full" />
        <button
          type="button"
          onClick={() => setInfo(true)}
          aria-label="Texnika va video"
          className="ios-press absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-[0.5px] border-white/15 bg-black/65 text-white backdrop-blur-md hover:bg-black/80"
        >
          <Info aria-hidden size={18} />
        </button>
      </div>

      <div className="space-y-4 short:space-y-2 lowh:space-y-2">
        <ExerciseHeader ex={ex} step={step} last={last} />
        <div className="ios-card rounded-[20px] p-4">
          <Stepper label="Qaytarishlar" value={value} onChange={onChange} min={0} max={300} size="xl" />
        </div>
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

/** Vaqtli mashq ko'rinishi (katta animatsiya + Apple Watch Activity Ring taymer) */
function TimeWork({ player, step, ex }: { player: PlayerState; step: Work; ex: Exercise }) {
  const sessions = useHistory((s) => s.sessions);
  const last = ex.category === "main" ? lastResult(ex.id, sessions, step.round, step.side, player.id) : undefined;
  const total = currentDuration(player) ?? 0;
  const [info, setInfo] = useState(false);
  return (
    <div className="grid w-full gap-6 landscape:grid-cols-2 landscape:items-center lg:gap-10">
      <div className="space-y-3">
        <div className="relative mx-auto w-full max-w-md">
          <ExerciseAnimation exercise={ex} eager controls cue={ex.cues[0]} aspect="aspect-[4/3]" className="w-full" />
          <button
            type="button"
            onClick={() => setInfo(true)}
            aria-label="Texnika va video"
            className="ios-press absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-[0.5px] border-white/15 bg-black/65 text-white backdrop-blur-md hover:bg-black/80"
          >
            <Info aria-hidden size={18} />
          </button>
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

      <Modal open={info} onClose={() => setInfo(false)} title={ex.nameUz}>
        <TechniqueDetails exercise={ex} />
        <div className="mt-4">
          <VideoButton exercise={ex} compact />
        </div>
      </Modal>
    </div>
  );
}

/**
 * Triset kartochkasi ichidagi vaqtli mashqlar (plank, wall-sit, isometric curl) uchun mini taymer.
 * Date.now() asosida sanaydi; oxirgi 3 soniyada tik-tik, 0 da tugash signali va tebranish beradi.
 */
function TrisetMiniTimer({ targetSec, name }: { targetSec: number; name: string }) {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [elapsedBase, setElapsedBase] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lastBeepRef = useRef(-1);

  const elapsed = running && startedAt != null ? elapsedBase + Math.max(0, (now - startedAt) / 1000) : elapsedBase;
  const rem = Math.max(0, targetSec - elapsed);
  const shown = Math.ceil(rem - 0.001);
  const frac = targetSec > 0 ? Math.min(1, rem / targetSec) : 0;

  useEffect(() => {
    if (!running || startedAt == null) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const left = Math.max(0, targetSec - (elapsedBase + Math.max(0, (t - startedAt) / 1000)));
      const sec = Math.ceil(left);
      const { sound, volume, vibration } = useSettings.getState().settings;
      if (left > 0 && sec >= 1 && sec <= 3 && sec !== lastBeepRef.current) {
        lastBeepRef.current = sec;
        if (sound) playCountdown(volume);
      }
      if (left <= 0) {
        setRunning(false);
        setStartedAt(null);
        setElapsedBase(targetSec);
        setDone(true);
        if (sound) playSignal("rest", volume);
        if (vibration) buzz(VIBRATION.rest);
      }
    };
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [running, startedAt, elapsedBase, targetSec]);

  const toggle = () => {
    unlockAudio();
    if (running) {
      const t = Date.now();
      setElapsedBase((b) => b + (startedAt != null ? Math.max(0, (t - startedAt) / 1000) : 0));
      setRunning(false);
      setStartedAt(null);
    } else {
      const t = Date.now();
      if (done || rem <= 0) {
        setElapsedBase(0);
        setDone(false);
      }
      lastBeepRef.current = -1;
      setNow(t);
      setStartedAt(t);
      setRunning(true);
    }
  };

  const reset = () => {
    setRunning(false);
    setStartedAt(null);
    setElapsedBase(0);
    setDone(false);
    lastBeepRef.current = -1;
  };

  const urgent = running && shown > 0 && shown <= 3;

  return (
    <div className="mb-2.5 rounded-[14px] bg-[#2c2c2e]/75 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div role="timer" aria-label={`${name}: ${shown} soniya qoldi`}>
          <span className={`tabular text-[20px] font-bold ${done ? "text-[#30d158]" : urgent ? "text-[#ff453a]" : "text-text"}`}>
            {done ? "Tugadi!" : formatClock(shown)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant={running ? "secondary" : "primary"}
            pill
            onClick={toggle}
            aria-label={running ? `${name}: taymerni to'xtatish` : `${name}: taymerni boshlash`}
            className="min-h-8 px-3 text-[13px]"
          >
            {running ? <Pause aria-hidden size={13} /> : <Play aria-hidden size={13} fill="currentColor" />}
            {running ? "Pauza" : done ? "Qayta" : "Boshlash"}
          </Button>
          {(elapsedBase > 0 || running || done) && (
            <button
              type="button"
              onClick={reset}
              aria-label={`${name}: taymerni qaytarish`}
              className="ios-press flex h-8 w-8 items-center justify-center rounded-full bg-[#3a3a3c] text-text hover:bg-[#48484a]"
            >
              <RotateCcw aria-hidden size={13} />
            </button>
          )}
        </div>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.12]">
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${urgent ? "bg-[#ff453a]" : "bg-[#30d158]"}`}
          style={{ width: `${Math.round(frac * 100)}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Triset: chapda bitta KATTA doimiy takrorlanadigan video (~60% kenglik),
 * o'ngda trisetdagi barcha mashqlar bitta oynada (istalganini bosib videosini ko'rish va takrorini sozlash mumkin).
 * Pastdagi bitta "Trisetni tugatdim (Dam olishga o'tish)" tugmasi bilan darhol dam olishga o'tiladi.
 */
function TrisetWork({
  player,
  group,
  activePos,
  onSelect,
  values,
  onChange,
}: {
  player: PlayerState;
  group: number[];
  activePos: number;
  onSelect: (pos: number) => void;
  values: Record<number, number>;
  onChange: (index: number, value: number) => void;
}) {
  const lookup = useLookup();
  const [activeModalEx, setActiveModalEx] = useState<Exercise | null>(null);
  const items = group.map((index) => ({ step: player.steps[index] as Work, index }));
  const safePos = Math.max(0, Math.min(activePos, items.length - 1));
  const current = items[safePos];
  const currentEx = current ? lookup(current.step.p.exerciseId) : undefined;
  const currentVal = current ? (values[current.index] ?? 0) : 0;
  const currentTimed = current ? player.targets[current.index] != null : false;

  if (!current || !currentEx) return null;

  return (
    <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-center lg:gap-6">
      {/* CHAP TOMON: Katta, uzoqdan ham tiniq ko'rinadigan doimiy video */}
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="relative mx-auto w-full max-w-[min(100%,calc(52vh*16/9))]">
          <ExerciseAnimation exercise={currentEx} eager autoplay controls cue={currentEx.cues[0]} aspect="aspect-video" className="w-full rounded-[22px]!" />
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border-[0.5px] border-white/15 bg-black/70 px-3 py-1 text-[13px] font-semibold text-[#30d158] backdrop-blur-md tabular">
            {safePos + 1} / {items.length} · {prescriptionLabel(current.step.p, currentEx, false)}
          </span>
          <button
            type="button"
            onClick={() => setActiveModalEx(currentEx)}
            aria-label="Texnika va video"
            className="ios-press absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border-[0.5px] border-white/15 bg-black/65 text-white backdrop-blur-md hover:bg-black/80"
          >
            <Info aria-hidden size={18} />
          </button>
        </div>

        {/* Tanlangan mashq nomi va baho */}
        <div className="ios-card flex items-center justify-between gap-3 rounded-[18px] px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="truncate text-[18px] font-bold leading-snug tracking-[-0.015em] text-text sm:text-[19px]">
              {currentEx.nameUz}
              {current.step.side ? ` · ${sideName(current.step.side, currentEx)}` : ""}
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-muted">{currentEx.muscles.join(" · ")}</p>
          </div>
          <div className="shrink-0">
            <RatingButtons exerciseId={currentEx.id} name={currentEx.nameUz} compact />
          </div>
        </div>
      </div>

      {/* O'NG TOMON: Trisetdagi barcha mashqlar bitta oynada */}
      <div className="flex min-w-0 flex-col gap-2">
        {items.map(({ step: st, index: idx }, i) => {
          const ex = lookup(st.p.exerciseId);
          if (!ex) return null;
          const isActive = i === safePos;
          const val = values[idx] ?? 0;
          const timed = player.targets[idx] != null;

          if (isActive) {
            return (
              <div
                key={idx}
                className="rounded-[20px] border border-[#30d158]/45 bg-[#1c1c1e] p-3.5 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.08)]"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#30d158] text-[13px] font-bold text-black">
                      {i + 1}
                    </span>
                    <span className="truncate text-[15px] font-semibold text-text">
                      {ex.nameUz}
                      {st.side ? ` · ${sideName(st.side, ex)}` : ""}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#30d158]/16 px-2.5 py-0.5 text-[12px] font-semibold text-[#30d158] tabular">
                    {prescriptionLabel(st.p, ex, false)}
                  </span>
                </div>

                {currentTimed && <TrisetMiniTimer key={`${idx}-${currentVal}`} targetSec={currentVal} name={ex.nameUz} />}

                <Stepper
                  label={`${ex.nameUz} ${timed ? "soniya" : "qaytarishlar"}`}
                  value={val}
                  onChange={(newVal) => onChange(idx, newVal)}
                  min={0}
                  max={timed ? 600 : 300}
                  step={timed ? 5 : 1}
                  suffix={timed ? "s" : undefined}
                  size="md"
                />
              </div>
            );
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(i)}
              className="ios-card ios-press flex w-full items-center justify-between gap-3 rounded-[18px] px-3.5 py-2.5 text-left hover:bg-[#2c2c2e]/85"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2c2c2e] text-[13px] font-semibold text-muted">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-text">
                    {ex.nameUz}
                    {st.side ? ` · ${sideName(st.side, ex)}` : ""}
                  </p>
                  <p className="truncate text-[12px] text-muted">{ex.muscles.join(" · ")}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#2c2c2e] px-2.5 py-1 text-[13.5px] font-semibold text-[#30d158] tabular">
                {val}
                {timed ? " s" : ""}
              </span>
            </button>
          );
        })}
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

/** Klaviaturali qurilmada (aniq ko'rsatkich bor) — tugmani Probel ham bosishini eslatadi. */
function SpaceHint() {
  return (
    <kbd className="ml-2 hidden rounded-full bg-black/15 px-2.5 py-0.5 font-sans text-[12px] font-semibold text-black/80 [@media(hover:hover)_and_(pointer:fine)]:inline-block">
      Probel
    </kbd>
  );
}

/** Apple iOS 18 / Apple Fitness+ Capsule Dock — yuqoridagi 4 ta boshqaruv tugmasi */
function Controls({
  player,
  onPrev,
  canPrev,
  onNext,
  nextLabel = "Keyingi",
  isAccent = false,
  isSkip = false,
  confirmFinish,
  setConfirmFinish,
}: {
  player: PlayerState;
  onPrev: () => void;
  canPrev: boolean;
  onNext: () => void;
  nextLabel?: string;
  isAccent?: boolean;
  isSkip?: boolean;
  confirmFinish: boolean;
  setConfirmFinish: (v: boolean) => void;
}) {
  const dispatch = useActive((s) => s.dispatch);
  const running = player.status === "running";
  const pillBase =
    "ios-press flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold tracking-[-0.01em] sm:min-h-[36px] sm:gap-2 sm:px-3.5 sm:text-[13.5px]";
  const neutralPill =
    "bg-[#2c2c2e]/95 text-white border-[0.5px] border-white/[0.08] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.08)] hover:bg-[#3a3a3c]";

  return (
    <>
      <nav
        aria-label="Mashg'ulot boshqaruvi"
        className="mx-auto grid w-full max-w-2xl grid-cols-4 gap-1.5 rounded-full border-[0.5px] border-white/[0.12] bg-[#161618]/95 p-1 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.10),0_4px_16px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          className={`${pillBase} ${neutralPill} disabled:opacity-30`}
          disabled={!canPrev}
          onClick={onPrev}
        >
          <SkipBack aria-hidden size={15} strokeWidth={2.2} className="shrink-0" />
          <span className="truncate">Oldingi</span>
        </button>
        <button
          type="button"
          className={`${pillBase} ${
            running
              ? neutralPill
              : "bg-[#ff9f0a] text-black shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35)] hover:brightness-105"
          }`}
          onClick={() => dispatch({ type: running ? "pause" : "resume", now: Date.now() })}
        >
          {running ? (
            <Pause aria-hidden size={15} strokeWidth={2.2} className="shrink-0" />
          ) : (
            <Play aria-hidden size={15} fill="currentColor" className="shrink-0" />
          )}
          <span className="truncate">{running ? "Pauza" : "Davom"}</span>
        </button>
        <button
          type="button"
          className={`${pillBase} ${
            isAccent
              ? "bg-[#30d158] text-black shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35)] hover:brightness-105"
              : isSkip
              ? "border-[0.5px] border-[#0a84ff]/28 bg-[#0a84ff]/18 text-[#0a84ff] hover:bg-[#0a84ff]/26"
              : neutralPill
          }`}
          onClick={onNext}
        >
          {isAccent ? (
            <CheckCircle2 aria-hidden size={15} strokeWidth={2.3} className="shrink-0" />
          ) : (
            <SkipForward aria-hidden size={15} strokeWidth={2.2} className="shrink-0" />
          )}
          <span className="truncate">{nextLabel}</span>
        </button>
        <button
          type="button"
          className={`${pillBase} border-[0.5px] border-[#ff453a]/25 bg-[#ff453a]/16 text-[#ff453a] hover:bg-[#ff453a]/25`}
          onClick={() => setConfirmFinish(true)}
        >
          <Square aria-hidden size={13} fill="currentColor" className="shrink-0" />
          <span className="truncate">Tugatish</span>
        </button>
      </nav>
      <ConfirmDialog
        open={confirmFinish}
        title="Mashg'ulot tugatilsinmi?"
        message="Bajarilgan barcha setlar jurnalda saqlanadi va xulosada ko'rsatiladi."
        confirmLabel="Tugatish"
        cancelLabel="Davom etish"
        danger
        onCancel={() => setConfirmFinish(false)}
        onConfirm={() => {
          setConfirmFinish(false);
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
  const [confirmFinish, setConfirmFinish] = useState(false);

  // Android apparat "Orqaga" tugmasi: mashg'ulotdan tasodifan chiqib ketmaslik uchun tasdiq oynasini ochadi.
  useEffect(() => {
    return subscribeBackButton(() => {
      setConfirmFinish(true);
    });
  }, []);

  // Android Foreground Service bildirishnomasidagi (+15s / O'tkazish) tugmalarini tinglash.
  useEffect(() => {
    return subscribeRestActions((action) => {
      if (action === "plus15") dispatch({ type: "adjust", delta: 15, now: Date.now() });
      else if (action === "skip") dispatch({ type: "next", now: Date.now() });
    });
  }, [dispatch]);

  // Ekran o'chiq paytda ham jonli dam olish taymeri (Android Foreground Service).
  const restDur = player.status === "running" && step?.kind === "rest" ? currentDuration(player) : undefined;
  const restEndAt =
    restDur != null ? Math.round(player.stepStartedAt + Math.max(0, restDur - player.pausedElapsed) * 1000) : null;
  const restReason = step?.kind === "rest" ? step.reason : null;
  const restNextExId = step?.kind === "rest" ? step.next?.exerciseId : undefined;
  useEffect(() => {
    if (restEndAt == null) {
      nativeStopRestTimer();
      return;
    }
    const nextEx = restNextExId ? lookup(restNextExId) : undefined;
    const title = restReason === "block" ? "Blok dami" : "Dam olish";
    const nextLabel = nextEx ? `Keyingi: ${nextEx.nameUz}` : "Keyingi qadamga tayyorlaning";
    nativeStartRestTimer(restEndAt, title, nextLabel);
    return () => {
      nativeStopRestTimer();
    };
  }, [restEndAt, restReason, restNextExId, lookup]);

  // Qaytarishli mashq tahriri holati (faqat joriy qadam indeksi uchun amal qiladi)
  const [repsEdits, setRepsEdits] = useState<{ stepIndex: number; value: number } | null>(null);

  // Triset ishi bo'lsa — aylanadagi barcha mashqlar bir oynada (bitta tugma bilan yakunlanadi).
  const group = trisetGroup(player);
  const trisetBlock = group && step?.kind === "work" ? blocks.find((b) => b.id === step.blockId) : undefined;
  const groupKey = group ? `${player.id}:${group[0]}` : "";

  // Foydalanuvchi o'zgartirgan qiymatlar faqat shu aylana uchun amal qiladi (boshqa aylanada — standart qiymatlar).
  const [edits, setEdits] = useState<{ key: string; values: Record<number, number> }>({ key: "", values: {} });
  // Triset ichida qaysi mashq (0..n-1) chapdagi katta videoda ko'rsatilayotgani
  const [trisetNav, setTrisetNav] = useState<{ key: string; pos: number }>({ key: "", pos: 0 });
  const trisetPos = trisetNav.key === groupKey ? Math.min(trisetNav.pos, Math.max(0, (group?.length ?? 1) - 1)) : 0;
  const selectTrisetPos = (pos: number) => setTrisetNav({ key: groupKey, pos });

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
  const finishTrisetRound = () => {
    tapHaptic("medium");
    dispatch({ type: "batch_next", now: Date.now(), logs: trisetValues });
  };
  const prevAction = () => {
    tapHaptic("light");
    dispatch({ type: "prev", now: Date.now() });
  };
  const canPrev = (group?.[0] ?? player.currentStepIndex) > 0;

  // Oddiy ishchi mashq uchun default va joriy takrorlar
  const currentEx = step?.kind === "work" ? lookup(step.p.exerciseId) : undefined;
  const currentLast =
    currentEx?.category === "main" && step?.kind === "work"
      ? lastResult(currentEx.id, sessions, (step as Work).round, (step as Work).side, player.id)
      : undefined;
  const currentDefault = step?.kind === "work" ? defaultReps((step as Work).p, currentLast) : 10;
  const activeReps =
    (repsEdits?.stepIndex === player.currentStepIndex ? repsEdits.value : null) ??
    player.logs[player.currentStepIndex]?.reps ??
    currentDefault;
  const setRepsValue = (value: number) => setRepsEdits({ stepIndex: player.currentStepIndex, value });
  const finishRepsWork = () => {
    tapHaptic("medium");
    dispatch({ type: "next", now: Date.now(), value: activeReps });
  };

  let onNextAction = () => dispatch({ type: "next", now: Date.now() });
  let nextLabel = "Keyingi";
  let isAccent = false;
  let isSkip = false;

  if (group && trisetBlock && step?.kind === "work") {
    onNextAction = finishTrisetRound;
    nextLabel = "Trisetni tugatdim";
    isAccent = true;
  } else if (step?.kind === "work") {
    if (player.targets[player.currentStepIndex] != null) {
      onNextAction = () => dispatch({ type: "next", now: Date.now() });
      nextLabel = "Keyingi";
      isAccent = true;
    } else {
      onNextAction = finishRepsWork;
      nextLabel = "Bajardim";
      isAccent = true;
    }
  } else if (step?.kind === "rest") {
    nextLabel = "O'tkazish";
    isAccent = false;
    isSkip = true;
  }

  // Probel — "Bajardim" / "Trisetni tugatdim". Pauza, vaqtli mashq va dam paytida ishlamaydi.
  const spaceConfirms =
    player.status === "running" && step?.kind === "work" && (!!(group && trisetBlock) || player.targets[player.currentStepIndex] == null);
  useSpaceConfirm(onNextAction, spaceConfirms);

  const upNext = step && (step.kind === "prepare" || step.kind === "transition" || step.kind === "rest") ? upNextFor(player, lookup) : undefined;

  let body: React.ReactNode = null;
  let bottomAction: { label: string; onClick: () => void } | null = null;

  if (!step) {
    body = (
      <div className="ios-card mx-auto w-full max-w-md rounded-[22px] p-6 text-center">
        <p className="text-[18px] font-bold">Qadam topilmadi</p>
        <p className="mt-1 text-[14px] text-muted">Mashg&apos;ulotni yakunlab natijalarni saqlashingiz mumkin.</p>
        <Button variant="primary" pill className="mt-4 w-full" onClick={() => dispatch({ type: "finish", now: Date.now() })}>
          Yakunlash
        </Button>
      </div>
    );
  } else if (step.kind === "prepare") {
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
    const afterStep = player.steps[group[group.length - 1] + 1];
    const finishText =
      afterStep?.kind === "rest"
        ? "Trisetni tugatdim (Dam olishga o'tish)"
        : afterStep?.kind === "done"
          ? "Trisetni tugatdim (Yakunlash)"
          : "Trisetni tugatdim";
    bottomAction = { label: finishText, onClick: finishTrisetRound };
    body = (
      <TrisetWork
        player={player}
        group={group}
        activePos={trisetPos}
        onSelect={selectTrisetPos}
        values={trisetValues}
        onChange={setTrisetValue}
      />
    );
  } else if (step.kind === "work") {
    const ex = lookup(step.p.exerciseId);
    if (ex) {
      if (player.targets[player.currentStepIndex] != null) {
        body = <TimeWork key={player.currentStepIndex} player={player} step={step} ex={ex} />;
      } else {
        bottomAction = { label: "Bajardim", onClick: finishRepsWork };
        body = (
          <RepsWork
            key={player.currentStepIndex}
            player={player}
            step={step}
            ex={ex}
            value={activeReps}
            onChange={(v) => setRepsValue(v)}
          />
        );
      }
    } else {
      body = (
        <div className="ios-card mx-auto w-full max-w-md rounded-[22px] p-6 text-center">
          <p className="text-[18px] font-bold">Mashq topilmadi ({step.p.exerciseId})</p>
          <Button variant="primary" pill className="mt-4 w-full" onClick={onNextAction}>
            Keyingisiga o&apos;tish
          </Button>
        </div>
      );
    }
  }

  const headerContext =
    group && trisetBlock && step?.kind === "work"
      ? `${blockKindLabel(trisetBlock)} · ${step.round}/${trisetBlock.rounds}-aylana`
      : step
        ? stepContext(step, blocks)
        : "";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-bg px-4 lg:h-dvh lg:max-w-none lg:overflow-hidden lg:px-6">
      <header className="ios-material sticky top-0 z-40 -mx-4 shrink-0 border-b-[0.5px] border-white/[0.10] px-4 pb-2.5 pt-[calc(0.5rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] lg:-mx-6 lg:px-6">
        <div className="mx-auto max-w-3xl space-y-2 lg:max-w-none">
          {/* Yuqori bir qator: jonli indikator + vaqt · joriy qadam · mashg'ulot nomi va foiz */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 items-center gap-2">
              <span
                aria-hidden
                className={`h-2 w-2 rounded-full ${
                  player.status === "running" ? "bg-[#30d158]" : "bg-[#ff9f0a]"
                }`}
              />
              <Elapsed player={player} />
              {player.status === "paused" && (
                <span
                  className="rounded-full bg-[#ff9f0a]/16 px-2 py-0.5 text-[11px] font-semibold text-[#ff9f0a]"
                  role="status"
                >
                  Pauza
                </span>
              )}
            </div>
            <p className="min-w-0 flex-1 truncate text-center text-[14px] font-semibold tracking-[-0.01em] text-text sm:text-[15px]">
              {headerContext}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden max-w-[240px] truncate text-right text-[13px] font-medium text-muted sm:inline">
                {player.title}
              </span>
              <span className="rounded-full bg-[#2c2c2e] px-2 py-0.5 text-[11.5px] font-semibold text-[#aeaeb2] tabular">
                {pct}%
              </span>
            </div>
          </div>

          <Controls
            player={player}
            onPrev={prevAction}
            canPrev={canPrev}
            onNext={onNextAction}
            nextLabel={nextLabel}
            isAccent={isAccent}
            isSkip={isSkip}
            confirmFinish={confirmFinish}
            setConfirmFinish={setConfirmFinish}
          />
        </div>

        {/* Sarlavha pastki qirrasiga biriktirilgan 3px iOS progress chizig'i */}
        <div
          className="absolute inset-x-0 bottom-0 h-[3px] w-full overflow-hidden bg-white/[0.08]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Mashg'ulot progressi"
        >
          <div
            className="h-full bg-[#30d158] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 items-center py-3 short:py-2 lowh:py-2 lg:overflow-hidden lg:py-3">
        <div key={groupKey || String(player.currentStepIndex)} className="step-enter w-full">
          {body}
        </div>
      </main>

      {bottomAction && (
        <footer className="ios-material sticky bottom-0 z-30 -mx-4 shrink-0 border-t-[0.5px] border-white/[0.10] px-4 pb-[calc(0.65rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] pt-2.5 lg:-mx-6 lg:px-6">
          <div className="mx-auto max-w-2xl">
            <Button
              variant="primary"
              size="lg"
              pill
              className="w-full min-h-[56px] text-[16px] font-semibold sm:text-[17px]"
              onClick={bottomAction.onClick}
            >
              <CheckCircle2 aria-hidden size={20} strokeWidth={2.3} /> {bottomAction.label}
              <SpaceHint />
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}
