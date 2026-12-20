import type { Block, Exercise, Prescription, SessionLog, SetLog, Step, Weekday } from "@/data/types";
import { defaultSeconds, lastResult } from "./stats";
import type { ExerciseLookup } from "./buildSession";

export type PlayerStatus = "idle" | "running" | "paused" | "finished";

export interface PlayerState {
  id: string;
  weekday: Weekday;
  date: string;
  title: string;
  steps: Step[];
  /** Boshlangan paytdagi bloklar nusxasi (sarlavhalar uchun; dastur keyin tahrirlansa ham mos qoladi). */
  blocks: Block[];
  /** Vaqtli ish qadamlari uchun maqsad (soniya), qadam indeksi bo'yicha. */
  targets: Record<number, number>;
  currentStepIndex: number;
  status: PlayerStatus;
  /** Joriy qadam (oxirgi davom ettirilgan payt) boshlangan vaqt, ms. */
  stepStartedAt: number;
  /** Pauzagacha qadamda o'tgan soniyalar. */
  pausedElapsed: number;
  /** Joriy qadam davomiyligiga qo'shilgan/ayrilgan soniyalar (+15 / −15). */
  adjust: number;
  sessionStartedAt: number;
  pausedAt?: number;
  pausedTotal: number; // ms
  endedAt?: number;
  /** Bajarilgan setlar qadam indeksi bo'yicha (orqaga qaytib qayta kiritish mumkin). */
  logs: Record<number, SetLog>;
  /** Oxirgi faollik — qayta ochilganda uzoq tanaffusni aniqlash uchun. */
  savedAt: number;
}

export type PlayerAction =
  | { type: "start"; now: number }
  | { type: "next"; now: number; value?: number }
  /** Triset aylanasini bir yo'la yakunlash: qiymatlar qadam indeksi bo'yicha, keyin aylanadan keyingi qadamga o'tiladi. */
  | { type: "batch_next"; now: number; logs: Record<number, number> }
  | { type: "prev"; now: number }
  | { type: "pause"; now: number }
  | { type: "resume"; now: number }
  | { type: "adjust"; delta: number; now: number }
  | { type: "tick"; now: number }
  | { type: "finish"; now: number }
  | { type: "restore"; now: number }
  | { type: "touch"; now: number };

/** Ilova shuncha vaqtdan ko'proq yopiq tursa, qayta ochilganda qadam taymeri boshidan boshlanadi. */
export const RESTORE_GAP_MS = 10 * 60 * 1000;

export function createPlayer(opts: {
  id: string;
  weekday: Weekday;
  date: string;
  title: string;
  steps: Step[];
  blocks?: Block[];
  history: SessionLog[];
  lookup: ExerciseLookup;
  now: number;
}): PlayerState {
  const targets: Record<number, number> = {};
  opts.steps.forEach((s, i) => {
    if (s.kind !== "work") return;
    const ex: Exercise | undefined = opts.lookup(s.p.exerciseId);
    if (ex?.measure !== "time") return;
    const last = ex.category === "main" ? lastResult(s.p.exerciseId, opts.history, s.round, s.side) : undefined;
    targets[i] = defaultSeconds(s.p, last);
  });
  return {
    id: opts.id,
    weekday: opts.weekday,
    date: opts.date,
    title: opts.title,
    steps: opts.steps,
    blocks: opts.blocks ?? [],
    targets,
    currentStepIndex: 0,
    status: "idle",
    stepStartedAt: opts.now,
    pausedElapsed: 0,
    adjust: 0,
    sessionStartedAt: opts.now,
    pausedTotal: 0,
    logs: {},
    savedAt: opts.now,
  };
}

/** Qadamning bazaviy davomiyligi (taymerli bo'lsa), aks holda undefined. */
export function baseDuration(state: PlayerState, index: number): number | undefined {
  const s = state.steps[index];
  if (!s) return undefined;
  if (s.kind === "prepare" || s.kind === "transition" || s.kind === "rest") return s.seconds;
  if (s.kind === "work") return state.targets[index];
  return undefined;
}

export function currentDuration(state: PlayerState): number | undefined {
  const d = baseDuration(state, state.currentStepIndex);
  return d == null ? undefined : Math.max(0, d + state.adjust);
}

/** Joriy qadamda o'tgan soniyalar (Date.now asosida — setInterval sanovi emas). */
export function stepElapsed(state: PlayerState, now: number): number {
  const live = state.status === "running" ? (now - state.stepStartedAt) / 1000 : 0;
  return state.pausedElapsed + Math.max(0, live);
}

export function stepRemaining(state: PlayerState, now: number): number | undefined {
  const d = currentDuration(state);
  return d == null ? undefined : d - stepElapsed(state, now);
}

export function sessionElapsed(state: PlayerState, now: number): number {
  const end = state.endedAt ?? now;
  const pausedNow = state.pausedAt != null ? end - state.pausedAt : 0;
  return Math.max(0, (end - state.sessionStartedAt - state.pausedTotal - pausedNow) / 1000);
}

/**
 * Joriy (yoki berilgan) qadam triset ishi bo'lsa — shu blok va aylanadagi barcha ish qadamlari indekslari
 * (ular bir oynada ko'rsatiladi va bitta tugma bilan yakunlanadi). Aks holda undefined.
 */
export function trisetGroup(state: PlayerState, index = state.currentStepIndex): number[] | undefined {
  const s = state.steps[index];
  if (s?.kind !== "work") return undefined;
  if (state.blocks.find((b) => b.id === s.blockId)?.kind !== "triset") return undefined;
  const out: number[] = [];
  state.steps.forEach((st, i) => {
    if (st.kind === "work" && st.blockId === s.blockId && st.round === s.round) out.push(i);
  });
  return out;
}

/** Trisetning shu aylanasidagi mashqlar, blokdagi tartibida: bir mashqning chap/o'ng qadamlari bitta bo'lib sanaladi. */
export function trisetExercises(state: PlayerState, index = state.currentStepIndex): Prescription[] | undefined {
  const group = trisetGroup(state, index);
  if (!group) return undefined;
  const byIndex = new Map<number, Prescription>();
  for (const i of group) {
    const s = state.steps[i];
    if (s.kind === "work" && !byIndex.has(s.index)) byIndex.set(s.index, s.p);
  }
  return [...byIndex.values()];
}

/** Joriy (yoki berilgan) qadamdan keyingi birinchi ish qadami — dam / o'tish / tayyorlanish paytidagi "Keyingi" uchun. */
export function nextWorkIndex(state: PlayerState, from = state.currentStepIndex): number | undefined {
  for (let i = from + 1; i < state.steps.length; i++) if (state.steps[i].kind === "work") return i;
  return undefined;
}

function logFor(state: PlayerState, index: number, value: number): SetLog | undefined {
  const s = state.steps[index];
  if (s?.kind !== "work") return undefined;
  const timed = state.targets[index] != null;
  return {
    exerciseId: s.p.exerciseId,
    date: state.date,
    blockId: s.blockId,
    round: s.round,
    ...(s.side ? { side: s.side } : {}),
    ...(timed ? { seconds: Math.round(value) } : { reps: Math.round(value) }),
  };
}

function unpauseIfPaused(state: PlayerState, now: number): PlayerState {
  if (state.status !== "paused") return state;
  return {
    ...state,
    status: "running",
    stepStartedAt: now,
    pausedTotal: state.pausedTotal + (state.pausedAt != null ? now - state.pausedAt : 0),
    pausedAt: undefined,
    savedAt: now,
  };
}

function goTo(state: PlayerState, index: number, startedAt: number, now: number): PlayerState {
  const clamped = Math.max(0, Math.min(index, state.steps.length - 1));
  const finished = state.steps[clamped]?.kind === "done";
  const pausedTotal = finished && state.pausedAt != null ? state.pausedTotal + (now - state.pausedAt) : state.pausedTotal;
  return {
    ...state,
    currentStepIndex: clamped,
    stepStartedAt: startedAt,
    pausedElapsed: 0,
    adjust: 0,
    pausedTotal,
    pausedAt: finished ? undefined : state.pausedAt,
    status: finished ? "finished" : state.status === "paused" ? "paused" : "running",
    ...(finished ? { endedAt: now } : {}),
    savedAt: now,
  };
}

function withLog(state: PlayerState, index: number, value: number | undefined): PlayerState {
  if (value == null) return state;
  const log = logFor(state, index, value);
  if (!log) return state;
  return { ...state, logs: { ...state.logs, [index]: log } };
}

export function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  const { now } = action;
  switch (action.type) {
    case "start":
      if (state.status !== "idle") return state;
      return { ...state, status: "running", stepStartedAt: now, sessionStartedAt: now, savedAt: now };

    case "next": {
      if (state.status === "finished" || state.status === "idle") return state;
      let value = action.value;
      // Vaqtli ishni erta tugatsa — haqiqatda o'tgan vaqt yoziladi.
      if (value == null && state.targets[state.currentStepIndex] != null) {
        value = Math.min(stepElapsed(state, now), currentDuration(state) ?? 0);
      }
      const resumed = unpauseIfPaused(state, now);
      const logged = withLog(resumed, resumed.currentStepIndex, value);
      return goTo(logged, logged.currentStepIndex + 1, now, now);
    }

    case "batch_next": {
      if (state.status === "finished" || state.status === "idle") return state;
      const group = trisetGroup(state);
      if (!group) return state;
      const resumed = unpauseIfPaused(state, now);
      // Faqat joriy aylana qadamlari yoziladi (eskirgan indekslar e'tiborga olinmaydi).
      const logged = group.reduce((acc, i) => withLog(acc, i, action.logs[i]), resumed);
      return goTo(logged, group[group.length - 1] + 1, now, now);
    }

    case "prev": {
      if (state.status === "idle") return state;
      // Trisetda butun aylana bitta oyna — undan oldingi qadamga qaytiladi; qaytgan qadam triset bo'lsa boshiga tushiladi.
      const rawTarget = (trisetGroup(state)?.[0] ?? state.currentStepIndex) - 1;
      if (rawTarget < 0) return state;
      const target = trisetGroup(state, rawTarget)?.[0] ?? rawTarget;
      return goTo(
        { ...state, status: state.status === "finished" ? "running" : state.status, endedAt: undefined, pausedAt: state.status === "finished" ? undefined : state.pausedAt },
        target,
        now,
        now,
      );
    }

    case "pause":
      if (state.status !== "running") return state;
      return {
        ...state,
        status: "paused",
        pausedElapsed: stepElapsed(state, now),
        pausedAt: now,
        savedAt: now,
      };

    case "resume":
      if (state.status !== "paused") return state;
      return {
        ...state,
        status: "running",
        stepStartedAt: now,
        pausedTotal: state.pausedTotal + (state.pausedAt != null ? now - state.pausedAt : 0),
        pausedAt: undefined,
        savedAt: now,
      };

    case "adjust": {
      const d = baseDuration(state, state.currentStepIndex);
      if (d == null) return state;
      const adjust = Math.max(-d, state.adjust + action.delta);
      return { ...state, adjust, savedAt: now };
    }

    case "tick": {
      // Taymerli qadam tugagan bo'lsa — keyingisiga o'tadi. Telefon bloklangan paytda bir nechta qadam
      // tugagan bo'lishi mumkin: har biri aynan tugagan paytdan boshlab zanjir bo'ylab hisoblanadi.
      if (state.status !== "running") return state;
      let s = state;
      for (let guard = 0; guard < 500; guard++) {
        const d = currentDuration(s);
        // Qaytarishli ish yoki triset oynasi (ichida vaqtli mashq bo'lsa ham) — foydalanuvchini kutadi.
        if (d == null || trisetGroup(s)) break;
        const endsAt = s.stepStartedAt + (d - s.pausedElapsed) * 1000;
        if (endsAt > now) break;
        const isTimedWork = s.steps[s.currentStepIndex]?.kind === "work";
        const logged = isTimedWork ? withLog(s, s.currentStepIndex, d) : s;
        s = goTo(logged, s.currentStepIndex + 1, endsAt, now);
        if (s.status === "finished") break;
      }
      return s;
    }

    case "finish":
      if (state.status === "finished") return state;
      return {
        ...state,
        status: "finished",
        endedAt: now,
        pausedTotal: state.pausedTotal + (state.pausedAt != null ? now - state.pausedAt : 0),
        pausedAt: undefined,
        savedAt: now,
      };

    case "restore": {
      // Ilova qayta ochildi. Qisqa tanaffus (sahifa yangilash) — taymer real vaqtda davom etadi.
      // Uzoq tanaffus — qadam boshidan boshlanadi, oradagi vaqt pauza hisoblanadi.
      if (state.status !== "running") return { ...state, savedAt: now };
      const gap = now - state.savedAt;
      if (gap <= RESTORE_GAP_MS) return state;
      return {
        ...state,
        stepStartedAt: now,
        pausedElapsed: 0,
        pausedTotal: state.pausedTotal + gap,
        savedAt: now,
      };
    }

    case "touch":
      return state.status === "running" || state.status === "paused" ? { ...state, savedAt: now } : state;
  }
}

/** Yakuniy jurnal uchun setlar ro'yxati (qadam tartibida). */
export function collectSets(state: PlayerState): SetLog[] {
  return Object.keys(state.logs)
    .map(Number)
    .sort((a, b) => a - b)
    .map((i) => state.logs[i]);
}

export function toSessionLog(state: PlayerState, extra: { rpe?: number; note?: string }): SessionLog {
  const done = state.steps[state.currentStepIndex]?.kind === "done";
  return {
    id: state.id,
    date: state.date,
    weekday: state.weekday,
    startedAt: state.sessionStartedAt,
    endedAt: state.endedAt ?? state.savedAt,
    sets: collectSets(state),
    completed: done,
    ...(extra.rpe != null ? { rpe: extra.rpe } : {}),
    ...(extra.note ? { note: extra.note } : {}),
  };
}

/** Progress ko'rsatkichi uchun: joriy qadam / jami (done hisobga olinmaydi). */
export function progressPercent(state: PlayerState): number {
  const total = state.steps.length - 1;
  if (total <= 0) return 100;
  return Math.round((Math.min(state.currentStepIndex, total) / total) * 100);
}
