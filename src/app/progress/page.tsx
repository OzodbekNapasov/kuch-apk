"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { WEEKDAYS, type SessionLog } from "@/data/types";
import { SimpleBars, SimpleLine, TableView } from "@/components/progress/Charts";
import { Button, Card, Page, PageHeader, Skeleton } from "@/components/ui";
import { exerciseSeries, formatTrend, weeklyVolume, weightStalled, weightTrendPerWeek } from "@/engine/stats";
import { DAY_SHORT, MONTH_NAMES, addDays, formatDate, mondayOf } from "@/lib/date";
import { formatKg } from "@/lib/format";
import { useToday } from "@/lib/useWorkout";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup, useProgram } from "@/store/program";

const shortDate = (d: string) => `${Number(d.slice(8))}.${d.slice(5, 7)}`;

function ExerciseChart({ sessions }: { sessions: SessionLog[] }) {
  const lookup = useLookup();
  const program = useProgram((s) => s.program);
  const options = useMemo(() => {
    const ids: string[] = [];
    for (const wd of WEEKDAYS)
      for (const b of program[wd].blocks)
        if (b.kind === "triset" || b.kind === "straight") for (const p of b.items) if (!ids.includes(p.exerciseId)) ids.push(p.exerciseId);
    for (const s of sessions)
      for (const x of s.sets) if (lookup(x.exerciseId)?.category === "main" && !ids.includes(x.exerciseId)) ids.push(x.exerciseId);
    return ids;
  }, [program, sessions, lookup]);
  const withData = options.find((id) => sessions.some((s) => s.sets.some((x) => x.exerciseId === id)));
  const [picked, setPicked] = useState<string | undefined>();
  const id = picked ?? withData ?? options[0];
  const [mode, setMode] = useState<"total" | "max">("max");
  const ex = id ? lookup(id) : undefined;
  const unit = ex?.measure === "time" ? " s" : "";
  const series = id ? exerciseSeries(id, sessions) : [];
  const data = series.map((r) => ({ x: r.date, y: mode === "total" ? r.total : r.max }));

  return (
    <Card>
      <h2 className="text-lg font-bold">Mashq bo&apos;yicha natija</h2>
      <label className="mt-3 block">
        <span className="sr-only">Mashqni tanlang</span>
        <select
          value={id}
          onChange={(e) => setPicked(e.target.value)}
          className="min-h-12 w-full rounded-2xl border border-white/10 bg-black/40 px-3 text-base text-text backdrop-blur-md outline-none focus:border-accent"
        >
          {options.map((o) => (
            <option key={o} value={o} className="bg-slate-900 text-text">
              {lookup(o)?.nameUz ?? o}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md" role="tablist" aria-label="Ko'rsatkich">
        {(
          [
            ["max", "Eng yaxshi set"],
            ["total", "Jami (barcha setlar)"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={mode === k}
            type="button"
            onClick={() => setMode(k)}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              mode === k ? "glass-btn-accent shadow-[0_0_12px_rgba(34,197,94,0.3)] text-white" : "text-muted hover:text-text hover:bg-white/[0.04]"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {data.length === 0 ? (
          <p className="py-10 text-center text-muted">Bu mashq bo&apos;yicha hali natija yo&apos;q.</p>
        ) : (
          <>
            <SimpleLine data={data} format={(v) => `${v}${unit}`} labelFormat={(l) => formatDate(l, true)} tickFormat={shortDate} />
            <TableView head={["Sana", mode === "max" ? "Eng yaxshi" : "Jami"]} rows={[...data].reverse().map((d) => [formatDate(d.x, true), `${d.y}${unit}`])} />
          </>
        )}
      </div>
    </Card>
  );
}

function Calendar({ sessions, today }: { sessions: SessionLog[]; today: string }) {
  const [offset, setOffset] = useState(0);
  const [y0, m0] = today.split("-").map(Number);
  const total = y0 * 12 + (m0 - 1) + offset;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  const first = `${y}-${String(m).padStart(2, "0")}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const start = mondayOf(first);
  const cells = Array.from({ length: Math.ceil((daysInMonth + (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7) / 7) * 7 }, (_, i) =>
    addDays(start, i),
  );
  const byDate = new Map<string, SessionLog[]>();
  for (const s of sessions) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  const monthCount = sessions.filter((s) => s.date.startsWith(first.slice(0, 7)) && s.completed).length;

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" aria-label="Oldingi oy" onClick={() => setOffset((o) => o - 1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <div className="text-center">
          <h2 className="text-lg font-bold">
            {MONTH_NAMES[m - 1]} {y}
          </h2>
          <p className="text-sm text-muted">{monthCount} ta mashg&apos;ulot</p>
        </div>
        <Button variant="ghost" aria-label="Keyingi oy" onClick={() => setOffset((o) => o + 1)} disabled={offset >= 0}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <span key={d}>{DAY_SHORT[d]}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const inMonth = d.slice(0, 7) === first.slice(0, 7);
          const list = byDate.get(d) ?? [];
          const done = list.some((s) => s.completed);
          const partial = !done && list.length > 0;
          return (
            <div
              key={d}
              aria-label={`${formatDate(d)}${done ? ", bajarildi" : partial ? ", qisman" : ""}`}
              className={`flex aspect-square items-center justify-center rounded-xl text-sm tabular ${
                !inMonth ? "opacity-30" : ""
              } ${done ? "bg-accent font-bold text-accent-ink" : partial ? "border-2 border-accent" : "bg-surface-2"} ${
                d === today ? "ring-2 ring-text" : ""
              }`}
            >
              {Number(d.slice(8))}
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-accent" /> bajarildi
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded border-2 border-accent" /> qisman
        </span>
      </p>
    </Card>
  );
}

function Volume({ sessions, today }: { sessions: SessionLog[]; today: string }) {
  const lookup = useLookup();
  const mainOnly = useMemo(
    () => sessions.map((s) => ({ ...s, sets: s.sets.filter((x) => lookup(x.exerciseId)?.category === "main") })),
    [sessions, lookup],
  );
  const data = weeklyVolume(mainOnly, today, 8).map((w) => ({ x: w.week, y: w.sets }));
  return (
    <Card>
      <h2 className="text-lg font-bold">Haftalik hajm (jami setlar)</h2>
      <p className="mb-2 text-sm text-muted">Oxirgi 8 hafta, cho&apos;zilishsiz</p>
      <SimpleBars data={data} format={(v) => `${v} set`} labelFormat={(l) => `${formatDate(l)} haftasi`} tickFormat={shortDate} />
      <TableView head={["Hafta", "Setlar"]} rows={[...data].reverse().map((d) => [`${formatDate(d.x)} haftasi`, d.y])} />
    </Card>
  );
}

function BodyWeight({ today }: { today: string }) {
  const logs = useHistory((s) => s.bodyWeight);
  const setWeight = useHistory((s) => s.setWeight);
  const deleteWeight = useHistory((s) => s.deleteWeight);
  const [date, setDate] = useState(today);
  const [kg, setKg] = useState(() => (logs.at(-1)?.kg ?? 60).toFixed(1));
  const [error, setError] = useState("");
  const trend = weightTrendPerWeek(logs, today);
  const stalled = weightStalled(logs, today);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = Number(kg.replace(",", "."));
    if (!Number.isFinite(v) || v < 25 || v > 250) {
      setError("Vaznni to'g'ri kiriting (25–250 kg).");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
      setError("Sana noto'g'ri.");
      return;
    }
    setError("");
    setWeight({ date, kg: Math.round(v * 10) / 10 });
  };

  return (
    <Card>
      <h2 className="text-lg font-bold">Tana vazni</h2>
      {trend != null && (
        <p className="mt-1 text-sm text-muted">
          Oxirgi 4 hafta: <span className="font-bold text-text">{formatTrend(trend)}</span>
        </p>
      )}
      {stalled && (
        <p className="mt-3 flex gap-2 rounded-2xl bg-warn-soft p-3 text-sm text-warn" role="alert">
          <AlertTriangle aria-hidden className="shrink-0" size={18} />
          Vazn o&apos;smayapti — kunlik ovqatni biroz ko&apos;paytirish kerak bo&apos;lishi mumkin.
        </p>
      )}
      <form onSubmit={submit} className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
        <label>
          <span className="mb-1 block text-xs text-muted">Sana</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-12 w-full min-w-0 rounded-2xl border border-border bg-surface-2 px-2 text-base"
          />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">kg</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="25"
            max="250"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            className="min-h-12 w-full min-w-0 rounded-2xl border border-border bg-surface-2 px-3 text-base tabular"
          />
        </label>
        <Button type="submit" variant="primary" className="self-end">
          Saqlash
        </Button>
      </form>
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="mt-4">
        {logs.length < 2 ? (
          <p className="py-6 text-center text-muted">Grafik uchun kamida 2 ta o&apos;lchov kiriting.</p>
        ) : (
          <SimpleLine
            data={logs.map((l) => ({ x: l.date, y: l.kg }))}
            format={formatKg}
            labelFormat={(l) => formatDate(l, true)}
            tickFormat={shortDate}
            domain={[Math.floor(Math.min(...logs.map((l) => l.kg)) - 0.5), Math.ceil(Math.max(...logs.map((l) => l.kg)) + 0.5)]}
            yTickFormat={(v) => String(Math.round(v * 10) / 10).replace(".", ",")}
          />
        )}
      </div>
      {logs.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="min-h-11 cursor-pointer py-2 text-muted">Barcha o&apos;lchovlar ({logs.length})</summary>
          <ul>
            {[...logs].reverse().map((l) => (
              <li key={l.date} className="flex items-center justify-between border-t border-border py-1">
                <span>{formatDate(l.date, true)}</span>
                <span className="flex items-center gap-2">
                  <span className="font-bold tabular">{formatKg(l.kg)}</span>
                  <button
                    type="button"
                    aria-label={`${formatDate(l.date)} o'lchovini o'chirish`}
                    onClick={() => deleteWeight(l.date)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:text-danger"
                  >
                    <Trash2 aria-hidden size={18} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function History({ sessions }: { sessions: SessionLog[] }) {
  const program = useProgram((s) => s.program);
  const deleteSession = useHistory((s) => s.deleteSession);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  if (!sessions.length) return null;
  return (
    <Card>
      <h2 className="text-lg font-bold">Tarix</h2>
      <ul className="mt-2">
        {[...sessions]
          .reverse()
          .slice(0, 20)
          .map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2 border-t border-border py-2">
              <span className="min-w-0">
                <span className="block font-medium">{program[s.weekday]?.title ?? "Mashg'ulot"}</span>
                <span className="block text-sm text-muted">
                  {formatDate(s.date, true)} · {Math.round((s.endedAt - s.startedAt) / 60000)} daq · {s.sets.length} set
                  {s.rpe ? ` · RPE ${s.rpe}` : ""}
                  {!s.completed ? " · qisman" : ""}
                </span>
                {s.note && <span className="block text-sm italic text-muted">“{s.note}”</span>}
              </span>
              {confirmId === s.id ? (
                <Button variant="danger" onClick={() => deleteSession(s.id)}>
                  O&apos;chirish
                </Button>
              ) : (
                <button
                  type="button"
                  aria-label="Mashg'ulotni o'chirish"
                  onClick={() => setConfirmId(s.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted"
                >
                  <Trash2 aria-hidden size={18} />
                </button>
              )}
            </li>
          ))}
      </ul>
    </Card>
  );
}

export default function ProgressPage() {
  const hydrated = useHydrated();
  const today = useToday();
  const sessions = useHistory((s) => s.sessions);

  return (
    <Page>
      <PageHeader title="Progress" subtitle={hydrated ? `${sessions.filter((s) => s.completed).length} ta mashg'ulot bajarilgan` : undefined} />
      {!hydrated || !today ? (
        <div className="space-y-4 px-4">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 px-4 lg:grid-cols-2">
          <ExerciseChart sessions={sessions} />
          <Calendar sessions={sessions} today={today.date} />
          <Volume sessions={sessions} today={today.date} />
          <BodyWeight today={today.date} />
          <History sessions={sessions} />
        </div>
      )}
    </Page>
  );
}

