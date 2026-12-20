"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Replace, RotateCcw, ThumbsDown, Trash2 } from "lucide-react";
import { WEEKDAYS, dayTitle, isEasyBlock, isEmptyDay, type Block, type Prescription, type Weekday } from "@/data/types";
import { ExercisePicker } from "@/components/program/ExercisePicker";
import { RatingButtons } from "@/components/RatingButtons";
import { dislikedIds } from "@/engine/ratings";
import { Button, Card, ConfirmDialog, Page, PageHeader, SegmentedControl, Skeleton, Stepper, Toggle } from "@/components/ui";
import { DAY_SHORT } from "@/lib/date";
import { blockKindLabel, formatMinutes } from "@/lib/format";
import { useDayPlan } from "@/lib/useWorkout";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup, useProgram } from "@/store/program";
import { useSettings } from "@/store/settings";
import { ROUNDS_MAX, ROUNDS_MIN } from "@/data/program";

const DAY_OPTIONS = WEEKDAYS.map((d) => ({ value: String(d), label: DAY_SHORT[d] }));

function NumField({ label, value, onChange }: { label: string; value?: number; onChange: (v?: number) => void }) {
  return (
    <label className="min-w-0 flex-1">
      <span className="mb-1 block text-[12px] font-medium text-muted">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={300}
        value={value ?? ""}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(Number.isFinite(n) && n > 0 ? Math.min(300, n) : undefined);
        }}
        className="min-h-10 w-full rounded-[10px] bg-[#1c1c1e] px-3 text-[15px] text-text tabular outline-none focus:ring-2 focus:ring-[#30d158]"
      />
    </label>
  );
}

function ItemEditor({ weekday, block, p, index }: { weekday: Weekday; block: Block; p: Prescription; index: number }) {
  const lookup = useLookup();
  const ex = lookup(p.exerciseId);
  const { updateItem, replaceItem, removeItem, moveItem } = useProgram.getState();
  const [picking, setPicking] = useState(false);
  const disliked = useHistory((s) => s.ratings[p.exerciseId] === "dislike");
  const isTime = ex?.measure === "time";
  const iconBtn =
    "ios-press flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#3a3a3c] text-text hover:bg-[#48484a] disabled:opacity-30";

  return (
    <li
      className={`rounded-[16px] p-3.5 ${
        disliked ? "border border-[#ff453a]/35 bg-[#ff453a]/[0.08]" : "bg-[#2c2c2e]/65"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-snug text-text">{ex?.nameUz ?? p.exerciseId}</p>
          {ex?.perSide && <p className="text-[13px] text-muted">har tomonga alohida</p>}
          <div className="mt-2">
            <RatingButtons exerciseId={p.exerciseId} name={ex?.nameUz ?? p.exerciseId} compact />
          </div>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" className={iconBtn} aria-label="Yuqoriga" disabled={index === 0} onClick={() => moveItem(weekday, block.id, index, -1)}>
            <ArrowUp aria-hidden size={16} />
          </button>
          <button
            type="button"
            className={iconBtn}
            aria-label="Pastga"
            disabled={index === block.items.length - 1}
            onClick={() => moveItem(weekday, block.id, index, 1)}
          >
            <ArrowDown aria-hidden size={16} />
          </button>
        </div>
      </div>

      <div className="mt-3">
        {isTime ? (
          <div className="flex gap-2">
            <NumField
              label="Min, soniya"
              value={p.secondsMin}
              onChange={(v) =>
                updateItem(weekday, block.id, index, {
                  secondsMin: v,
                  ...(v != null && p.secondsMax != null && v > p.secondsMax ? { secondsMax: v } : {}),
                })
              }
            />
            <NumField
              label="Maks, soniya"
              value={p.secondsMax}
              onChange={(v) =>
                updateItem(weekday, block.id, index, {
                  secondsMax: v,
                  ...(v != null && p.secondsMin != null && v < p.secondsMin ? { secondsMin: v } : {}),
                })
              }
            />
          </div>
        ) : (
          <>
            <Toggle
              label="Maksimum (charchaguncha)"
              checked={!!p.toFailure}
              onChange={(v) =>
                updateItem(weekday, block.id, index, v ? { toFailure: true, repsMin: undefined, repsMax: undefined } : { toFailure: false, repsMin: 10, repsMax: 12 })
              }
            />
            {!p.toFailure && (
              <div className="mt-2 flex gap-2">
                <NumField
                  label="Min qaytarish"
                  value={p.repsMin}
                  onChange={(v) =>
                    updateItem(weekday, block.id, index, {
                      repsMin: v,
                      ...(v != null && p.repsMax != null && v > p.repsMax ? { repsMax: v } : {}),
                    })
                  }
                />
                <NumField
                  label="Maks qaytarish"
                  value={p.repsMax}
                  onChange={(v) =>
                    updateItem(weekday, block.id, index, {
                      repsMax: v,
                      ...(v != null && p.repsMin != null && v < p.repsMin ? { repsMin: v } : {}),
                    })
                  }
                />
              </div>
            )}
          </>
        )}
      </div>

      {disliked && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-[#ff453a]">
          <ThumbsDown aria-hidden size={15} className="shrink-0" /> Sizga yoqmagan — boshqa mashqqa almashtirishingiz mumkin.
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant={disliked ? "primary" : undefined} onClick={() => setPicking(true)}>
          <Replace aria-hidden size={16} /> Almashtirish
        </Button>
        <Button variant="danger" onClick={() => removeItem(weekday, block.id, index)} disabled={block.items.length <= 1}>
          <Trash2 aria-hidden size={16} /> O&apos;chirish
        </Button>
      </div>
      <ExercisePicker
        open={picking}
        title="Mashqni almashtirish"
        defaultCategory={block.kind === "warmup" ? "warmup" : block.kind === "cooldown" ? "stretch" : "main"}
        onClose={() => setPicking(false)}
        onPick={(id) => {
          const next = lookup(id);
          replaceItem(
            weekday,
            block.id,
            index,
            next?.measure === "time"
              ? { exerciseId: id, focus: p.focus, secondsMin: p.secondsMin ?? 30, secondsMax: p.secondsMax ?? 45 }
              : {
                  ...p,
                  exerciseId: id,
                  secondsMin: undefined,
                  secondsMax: undefined,
                  repsMin: p.toFailure ? undefined : (p.repsMin ?? 12),
                  repsMax: p.toFailure ? undefined : (p.repsMax ?? 15),
                },
          );
        }}
      />
    </li>
  );
}

function BlockEditor({ weekday, block }: { weekday: Weekday; block: Block }) {
  const { setRounds, setRest, addItem } = useProgram.getState();
  const restDefault = useSettings((st) => st.settings.restRoundSec);
  const lookup = useLookup();
  const [adding, setAdding] = useState(false);
  const easy = isEasyBlock(block);
  return (
    <Card>
      <h3 className="text-[18px] font-bold tracking-[-0.015em] text-text">{blockKindLabel(block)}</h3>
      {!easy && (
        <div className="mt-3 space-y-3 divide-y-[0.5px] divide-border">
          <div>
            <p className="mb-2 text-[13px] font-medium text-muted">{block.kind === "straight" ? "Setlar soni" : "Aylanishlar soni"}</p>
            <Stepper
              label={block.kind === "straight" ? "Setlar soni" : "Aylanishlar soni"}
              value={block.rounds}
              min={ROUNDS_MIN}
              max={ROUNDS_MAX}
              onChange={(v) => setRounds(weekday, block.id, v)}
              suffix={block.kind === "straight" ? "set" : "aylanish"}
            />
          </div>
          <div className="pt-3">
            <p className="mb-2 text-[13px] font-medium text-muted">
              {block.kind === "straight" ? "Setlar orasidagi dam" : "Aylanishlar orasidagi dam"}
            </p>
            <Stepper
              label={block.kind === "straight" ? "Setlar orasidagi dam" : "Aylanishlar orasidagi dam"}
              value={block.restSeconds ?? restDefault}
              min={15}
              max={300}
              step={15}
              onChange={(v) => setRest(weekday, block.id, v)}
              suffix="s"
            />
          </div>
        </div>
      )}
      <ol className="mt-4 space-y-2.5">
        {block.items.map((p, i) => (
          <ItemEditor key={`${p.exerciseId}-${i}`} weekday={weekday} block={block} p={p} index={i} />
        ))}
      </ol>
      <Button className="mt-3 w-full" onClick={() => setAdding(true)}>
        <Plus aria-hidden size={18} /> Mashq qo&apos;shish
      </Button>
      <ExercisePicker
        open={adding}
        title="Mashq qo'shish"
        defaultCategory={block.kind === "warmup" ? "warmup" : block.kind === "cooldown" ? "stretch" : "main"}
        onClose={() => setAdding(false)}
        onPick={(id) => {
          const ex = lookup(id);
          addItem(
            weekday,
            block.id,
            ex?.measure === "time" ? { exerciseId: id, secondsMin: 30, secondsMax: 45 } : { exerciseId: id, repsMin: 12, repsMax: 15 },
          );
        }}
      />
    </Card>
  );
}

function DayEditor({ weekday }: { weekday: Weekday }) {
  const { day, seconds } = useDayPlan(weekday);
  const ratings = useHistory((s) => s.ratings);
  const lookup = useLookup();
  const min = seconds / 60;
  const warn = min > 150;
  const disliked = dislikedIds(
    day.blocks.flatMap((b) => b.items.map((p) => p.exerciseId)),
    ratings,
  );
  return (
    <div className="mt-2 space-y-4">
      <p
        className={`rounded-[14px] px-4 py-3 text-center text-[15px] font-semibold ${
          warn ? "bg-[#ff9f0a]/16 text-[#ff9f0a]" : "bg-[#30d158]/16 text-[#30d158]"
        }`}
        role="status"
      >
        {isEmptyDay(day) ? "Bu kun uchun mashqlar hali kiritilmagan" : `${dayTitle(day)}: ${formatMinutes(seconds)}`}
        {warn && " — 150 daqiqadan uzun"}
      </p>
      {disliked.length > 0 && (
        <p className="flex gap-2 rounded-[14px] bg-[#ff453a]/14 px-3.5 py-3 text-[13.5px] text-[#ff453a]" role="note">
          <ThumbsDown aria-hidden size={17} className="mt-0.5 shrink-0" />
          <span>
            Yoqmagan mashqlar: <span className="font-semibold">{disliked.map((id) => lookup(id)?.nameUz ?? id).join(", ")}</span>. Pastda
            &quot;Almashtirish&quot; tugmasi bilan boshqasini tanlang.
          </span>
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {day.blocks.map((b) => (
          <BlockEditor key={b.id} weekday={weekday} block={b} />
        ))}
      </div>
    </div>
  );
}

export default function ProgramPage() {
  const hydrated = useHydrated();
  const [wd, setWd] = useState<Weekday>(1);
  const [confirm, setConfirm] = useState(false);
  const reset = useProgram((s) => s.resetProgram);

  return (
    <Page>
      <PageHeader title="Dastur" subtitle="Aylanishlar, qaytarishlar va mashqlarni tahrirlang" />
      <div className="px-4 pb-8">
        <div className="ios-material sticky top-0 z-20 -mx-4 border-b-[0.5px] border-white/[0.08] px-4 py-2.5 lg:-ml-8 lg:-mr-12 lg:pl-8 lg:pr-12">
          <div className="lg:max-w-md">
            <SegmentedControl
              options={DAY_OPTIONS}
              value={String(wd)}
              onChange={(v) => setWd(Number(v) as Weekday)}
              ariaLabel="Hafta kuni"
            />
          </div>
        </div>
        {hydrated ? <DayEditor weekday={wd} /> : <Skeleton className="mt-2 h-96" />}
        <Button variant="danger" className="mt-6 w-full lg:w-auto" onClick={() => setConfirm(true)}>
          <RotateCcw aria-hidden size={17} /> Standart dasturga qaytarish
        </Button>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Standart dasturga qaytarilsinmi?"
        message="Barcha kunlardagi o'zgarishlaringiz bekor qilinadi. Tarix va sozlamalar saqlanib qoladi."
        confirmLabel="Qaytarish"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          reset();
          setConfirm(false);
        }}
      />
    </Page>
  );
}
