import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PROGRAM, MIN_ROUNDS, ROUNDS_MAX, ROUNDS_MIN, STRAIGHT_REST_SEC, TARGET_REPS, TRISET_REST_SEC } from "@/data/program";
import { EXERCISE_MAP } from "@/data/library";
import { WEEKDAYS, isEasyBlock, isEmptyDay, type Block, type Exercise, type Prescription, type Program, type Weekday } from "@/data/types";

export interface ProgramData {
  program: Program;
  /** Foydalanuvchi qo'shgan mashqlar */
  customExercises: Record<string, Exercise>;
}

interface ProgramStore extends ProgramData {
  setRounds: (wd: Weekday, blockId: string, rounds: number) => void;
  /** Barcha kunlardagi har blokda bir xil set / aylana soni (Sozlamalar) */
  setAllRounds: (rounds: number) => void;
  /** Blokdagi aylanish/setlar orasidagi dam (soniya) */
  setRest: (wd: Weekday, blockId: string, seconds: number) => void;
  updateItem: (wd: Weekday, blockId: string, index: number, patch: Partial<Prescription>) => void;
  replaceItem: (wd: Weekday, blockId: string, index: number, p: Prescription) => void;
  addItem: (wd: Weekday, blockId: string, p: Prescription) => void;
  removeItem: (wd: Weekday, blockId: string, index: number) => void;
  moveItem: (wd: Weekday, blockId: string, index: number, dir: -1 | 1) => void;
  addCustomExercise: (e: Exercise) => void;
  resetProgram: () => void;
  replaceAll: (data: ProgramData) => void;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export { TRISET_REST_SEC };

/** v12 migratsiyasi: triset — 2 daqiqa, oddiy setlar — 1,5 daqiqa dam (qizish/sovushga tegilmaydi). */
export function withRestTimes(program: Program): Program {
  const out = { ...program };
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    out[wd] = {
      ...out[wd],
      blocks: out[wd].blocks.map((b) =>
        b.kind === "triset" ? { ...b, restSeconds: TRISET_REST_SEC } : b.kind === "straight" ? { ...b, restSeconds: STRAIGHT_REST_SEC } : b,
      ),
    };
  }
  return out;
}

const clampRounds = (n: number) => Math.max(ROUNDS_MIN, Math.min(ROUNDS_MAX, Math.round(n)));

/** Barcha kunlardagi har blokda `rounds` set / aylana (qizish va cho'zilishga tegilmaydi). */
export function withAllRounds(program: Program, rounds: number): Program {
  const n = clampRounds(rounds);
  const out = { ...program };
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    out[wd] = { ...out[wd], blocks: out[wd].blocks.map((b) => (isEasyBlock(b) ? b : { ...b, rounds: n })) };
  }
  return out;
}

/** Hamma bloklarda set / aylana soni bir xil bo'lsa — o'sha son, aks holda undefined. */
export function commonRounds(program: Program): number | undefined {
  const all = new Set(Object.values(program).flatMap((d) => d.blocks.filter((b) => !isEasyBlock(b)).map((b) => b.rounds)));
  return all.size === 1 ? [...all][0] : undefined;
}

/** v11 migratsiyasi: har blokda kamida `min` set / aylana (ko'pi o'zgarmaydi). */
export function withMinRounds(program: Program, min: number): Program {
  const out = { ...program };
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    out[wd] = { ...out[wd], blocks: out[wd].blocks.map((b) => (b.rounds < min ? { ...b, rounds: min } : b)) };
  }
  return out;
}

/** v10 migratsiyasi: takrorli mashqlar (vaqtli va "maksimum"dan tashqari) — aniq `reps` takror. */
export function withRepsTarget(program: Program, reps: number): Program {
  const out = { ...program };
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    out[wd] = {
      ...out[wd],
      blocks: out[wd].blocks.map((b) => ({
        ...b,
        items: b.items.map((p) => (p.toFailure || (p.repsMin == null && p.repsMax == null) ? p : { ...p, repsMin: reps, repsMax: reps })),
      })),
    };
  }
  return out;
}

/**
 * Tashqaridan kelgan dastur (bulut, zaxira nusxa) migratsiyadan o'tmaydi: u yangi kun qo'shilishidan oldin saqlangan bo'lsa,
 * o'sha kun yana bo'shab qoladi. Hech qachon to'ldirilmagan (bloksiz) kunlarga standart dastur qo'yiladi;
 * UI blokni o'chira olmaydi, shuning uchun foydalanuvchi bo'shatgan kunda bloklar qoladi va unga tegilmaydi.
 */
export function withDefaultsForBlankDays(program: Program): Program {
  const out = { ...program };
  for (const wd of WEEKDAYS) if (!out[wd]?.blocks?.length) out[wd] = clone(DEFAULT_PROGRAM[wd]);
  return out;
}

/** v9 migratsiyasi: qizish va sovush bloklari olib tashlanadi, qolgan bloklar va tahrirlar o'zgarmaydi. */
export function withoutWarmupCooldown(program: Program): Program {
  const out = { ...program };
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    out[wd] = { ...out[wd], blocks: out[wd].blocks.filter((b) => b.kind !== "warmup" && b.kind !== "cooldown") };
  }
  return out;
}

/** Yangi kun dasturi: saqlangan kun bo'sh bo'lsa — standart dastur qo'yiladi (foydalanuvchi tahriri bo'lsa tegilmaydi). */
export function withDefaultDayIfEmpty(program: Program, wd: Weekday): Program {
  if (program[wd] && !isEmptyDay(program[wd])) return program;
  return { ...program, [wd]: clone(DEFAULT_PROGRAM[wd]) };
}

/** v7 migratsiyasi: triset bloklarida dam 2 daqiqa; eslatma (UI'da tahrirlanmaydi) standart dasturdagisiga yangilanadi. */
export function withTrisetRest(program: Program): Program {
  const out = clone(program);
  for (const wd of Object.keys(out) as unknown as Weekday[]) {
    const defaults = DEFAULT_PROGRAM[wd]?.blocks ?? [];
    out[wd].blocks = out[wd].blocks.map((b) => {
      if (b.kind !== "triset") return b;
      const note = defaults.find((d) => d.id === b.id)?.note ?? b.note;
      return { ...b, restSeconds: TRISET_REST_SEC, ...(note ? { note } : {}) };
    });
  }
  return out;
}

function editBlock(
  program: Program,
  wd: Weekday,
  blockId: string,
  fn: (items: Prescription[], block: Block) => Partial<Block> | void,
): Program {
  const day = program[wd];
  return {
    ...program,
    [wd]: {
      ...day,
      blocks: day.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const items = [...b.items];
        const patch = fn(items, b) ?? {};
        return { ...b, items, ...patch };
      }),
    },
  };
}

export const useProgram = create<ProgramStore>()(
  persist(
    (set) => ({
      program: clone(DEFAULT_PROGRAM),
      customExercises: {},
      setRounds: (wd, blockId, rounds) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, () => ({ rounds: clampRounds(rounds) })),
        })),
      setAllRounds: (rounds) => set((s) => ({ program: withAllRounds(s.program, rounds) })),
      setRest: (wd, blockId, seconds) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, () => ({ restSeconds: Math.max(15, Math.min(300, seconds)) })),
        })),
      updateItem: (wd, blockId, index, patch) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, (items) => {
            items[index] = { ...items[index], ...patch };
          }),
        })),
      replaceItem: (wd, blockId, index, p) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, (items) => {
            items[index] = p;
          }),
        })),
      addItem: (wd, blockId, p) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, (items) => {
            items.push(p);
          }),
        })),
      removeItem: (wd, blockId, index) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, (items) => {
            items.splice(index, 1);
          }),
        })),
      moveItem: (wd, blockId, index, dir) =>
        set((s) => ({
          program: editBlock(s.program, wd, blockId, (items) => {
            const j = index + dir;
            if (j < 0 || j >= items.length) return;
            [items[index], items[j]] = [items[j], items[index]];
          }),
        })),
      addCustomExercise: (e) => set((s) => ({ customExercises: { ...s.customExercises, [e.id]: e } })),
      resetProgram: () => set({ program: clone(DEFAULT_PROGRAM) }),
      replaceAll: (data) => set({ program: withDefaultsForBlankDays(data.program), customExercises: data.customExercises ?? {} }),
    }),
    {
      name: "kuch-program",
      // v4: standart mashqlar olib tashlandi (dasturni foydalanuvchi beradi).
      // Eski nusxa yangi (bo'sh) standart dasturga almashtiriladi, foydalanuvchi o'zi yaratgan mashqlar saqlanadi.
      // v5: Dushanba — foydalanuvchining "Push" dasturi.
      // v6: Chorshanba — foydalanuvchining "Oyoq + qorin" dasturi (sovushsiz).
      // v7: har triset aylanasidan keyin 2 daqiqa dam (mashqlar va boshqa tahrirlar saqlanadi).
      // v8: Payshanba — foydalanuvchining "Pull Day" dasturi (kun bo'sh bo'lsa qo'shiladi).
      // v9: foydalanuvchi so'rovi bilan barcha kunlardan qizish va sovush bloklari olib tashlandi.
      // v10: foydalanuvchi so'rovi bilan barcha takrorli mashqlar — 25 takror.
      // v11: foydalanuvchi so'rovi bilan har blokda kamida 4 set / aylana.
      // v12: dam — triset 2 daqiqa, oddiy setlar 1,5 daqiqa (barcha bloklarda bir xil).
      // v13: Shanba — foydalanuvchining "Oyoq + qo'llar + yelka" dasturi (kun bo'sh bo'lsa qo'shiladi).
      version: 13,
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Partial<ProgramData>;
        if (version < 6 || !s.program) return { program: clone(DEFAULT_PROGRAM), customExercises: s.customExercises ?? {} };
        let program = s.program;
        if (version < 7) program = withTrisetRest(program);
        if (version < 8) program = withDefaultDayIfEmpty(program, 4);
        if (version < 9) program = withoutWarmupCooldown(program);
        if (version < 10) program = withRepsTarget(program, TARGET_REPS);
        if (version < 11) program = withMinRounds(program, MIN_ROUNDS);
        if (version < 12) program = withRestTimes(program);
        if (version < 13) program = withDefaultDayIfEmpty(program, 6);
        return { ...s, program } as ProgramData;
      },
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ program: s.program, customExercises: s.customExercises }),
    },
  ),
);

/** Kutubxona + foydalanuvchi mashqlari bo'yicha qidirish. */
export function lookupWith(custom: Record<string, Exercise>) {
  return (id: string): Exercise | undefined => custom[id] ?? EXERCISE_MAP[id];
}

/** Hook: joriy lookup funksiyasi (foydalanuvchi mashqlari bilan). */
export function useLookup() {
  const custom = useProgram((s) => s.customExercises);
  return useMemo(() => lookupWith(custom), [custom]);
}
