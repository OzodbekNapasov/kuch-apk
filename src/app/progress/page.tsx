"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, ChevronsUpDown, Trash2 } from "lucide-react";
import { WEEKDAYS, dayTitle, type SessionLog } from "@/data/types";
import { SimpleBars, SimpleLine, TableView } from "@/components/progress/Charts";
import { Button, Card, Page, PageHeader, SegmentedControl, Skeleton } from "@/components/ui";
import { exerciseSeries, formatTrend, weeklyVolume, weightStalled, weightTrendPerWeek } from "@/engine/stats";
import { DAY_SHORT, MONTH_NAMES, addDays, formatDate, mondayOf } from "@/lib/date";
import { formatKg } from "@/lib/format";
import { useToday } from "@/lib/useWorkout";
import { useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { useLookup, useProgram } from "@/store/program";

const shortDate = (d: string) => `${Number(d.slice(8))}.${d.slice(5, 7)}`;

const CHART_MODES = [
  { value: "max", label: "Eng yaxshi set" },
  { value: "total", label: "Jami (barcha setlar)" },
] as const;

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
      <h2 className="text-[18px] font-bold tracking-[-0.015em] text-text">Mashq bo&apos;yicha natija</h2>
      <label className="relative mt-3 block">
        <span className="sr-only">Mashqni tanlang</span>
        <select
          value={id ?? ""}
          onChange={(e) => setPicked(e.target.value)}
          className="min-h-11 w-full appearance-none rounded-[12px] border-[0.5px] border-white/[0.08] bg-[#2c2c2e] pl-3.5 pr-10 text-[15px] font-medium text-text outline-none focus:ring-2 focus:ring-[#30d158]"
        >
          {options.map((o) => (
            <option key={o} value={o} className="bg-[#1c1c1e] text-text">
              {lookup(o)?.nameUz ?? o}
            </option>
          ))}
        </select>
        <ChevronsUpDown aria-hidden size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
      </label>
      <div className="mt-3">
        <SegmentedControl options={CHART_MODES} value={mode} onChange={setMode} ariaLabel="Ko'rsatkich" />
      </div>
      <div className="mt-3">
        {data.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-muted">Bu mashq bo&apos;yicha hali natija yo&apos;q.</p>
        ) : (
          <>
            <SimpleLine data={data} format={(v) => `${v}${unit}`} labelFormat={(l) => formatDate(l, true)} tickFormat={shortDate} />
            <TableView
              head={["Sana", mode === "max" ? "Eng yaxshi" : "Jami"]}
              rows={[...data].reverse().map((d) => [formatDate(d.x, true), `${d.y}${unit}`])}
            />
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
        <Button variant="ghost" aria-label="Oldingi oy" onClick={() => setOffset((o) => o - 1)} className="px-2.5 text-[#0a84ff]">
          <ChevronLeft aria-hidden size={20} />
        </Button>
        <div className="text-center">
          <h2 className="text-[18px] font-bold tracking-[-0.015em] text-text">
            {MONTH_NAMES[m - 1]} {y}
          </h2>
          <p className="text-[13px] text-muted">{monthCount} ta mashg&apos;ulot</p>
        </div>
        <Button
          variant="ghost"
          aria-label="Keyingi oy"
          onClick={() => setOffset((o) => o + 1)}
          disabled={offset >= 0}
          className="px-2.5 text-[#0a84ff]"
        >
          <ChevronRight aria-hidden size={20} />
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[12px] font-medium text-muted">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <span key={d}>{DAY_SHORT[d]}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((d) => {
          const inMonth = d.slice(0, 7) === first.slice(0, 7);
          const list = byDate.get(d) ?? [];
          const done = list.some((s) => s.completed);
          const partial = !done && list.length > 0;
          return (
            <div
              key={d}
              aria-label={`${formatDate(d)}${done ? ", bajarildi" : partial ? ", qisman" : ""}`}
              className={`flex aspect-square items-center justify-center rounded-full text-[13.5px] font-medium tabular ${
                !inMonth ? "opacity-25" : ""
              } ${
                done
                  ? "bg-[#30d158] font-semibold text-black"
                  : partial
                  ? "border-[1.5px] border-[#30d158] text-[#30d158]"
                  : "bg-[#2c2c2e]/65 text-text"
              } ${d === today ? "ring-2 ring-white/80 ring-offset-2 ring-offset-[#1c1c1e]" : ""}`}
            >
              {Number(d.slice(8))}
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#30d158]" /> bajarildi
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-[#30d158]" /> qisman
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
      <h2 className="text-[18px] font-bold tracking-[-0.015em] text-text">Haftalik hajm (jami setlar)</h2>
      <p className="mb-2 mt-0.5 text-[13px] text-muted">Oxirgi 8 hafta, cho&apos;zilishsiz</p>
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
      <h2 className="text-[18px] font-bold tracking-[-0.015em] text-text">Tana vazni</h2>
      {trend != null && (
        <p className="mt-1 text-[13.5px] text-muted">
          Oxirgi 4 hafta: <span className="font-semibold text-text tabular">{formatTrend(trend)}</span>
        </p>
      )}
      {stalled && (
        <p className="mt-3 flex gap-2 rounded-[14px] bg-[#ff9f0a]/14 px-3.5 py-2.5 text-[13.5px] text-[#ff9f0a]" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 shrink-0" size={17} />
          Vazn o&apos;smayapti — kunlik ovqatni biroz ko&apos;paytirish kerak bo&apos;lishi mumkin.
        </p>
      )}
      <form onSubmit={submit} className="mt-3 grid grid-cols-2 gap-2 min-[460px]:grid-cols-[1fr_1fr_auto]">
        <label className="min-w-0">
          <span className="mb-1 block text-[12px] font-medium text-muted">Sana</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-[12px] bg-[#2c2c2e] px-2.5 text-[15px] text-text outline-none focus:ring-2 focus:ring-[#30d158]"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[12px] font-medium text-muted">kg</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="25"
            max="250"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-[12px] bg-[#2c2c2e] px-3 text-[15px] text-text tabular outline-none focus:ring-2 focus:ring-[#30d158]"
          />
        </label>
        <Button type="submit" variant="primary" className="col-span-2 self-end min-[460px]:col-span-1">
          Saqlash
        </Button>
      </form>
      {error && (
        <p className="mt-2 text-[13px] text-[#ff453a]" role="alert">
          {error}
        </p>
      )}
      <div className="mt-4">
        {logs.length < 2 ? (
          <p className="py-6 text-center text-[14px] text-muted">Grafik uchun kamida 2 ta o&apos;lchov kiriting.</p>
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
        <details className="group mt-2 text-[14px]">
          <summary className="flex min-h-10 cursor-pointer items-center justify-between py-2 font-medium text-[#0a84ff]">
            <span>Barcha o&apos;lchovlar ({logs.length})</span>
            <ChevronRight aria-hidden size={16} className="text-muted transition-transform duration-200 group-open:rotate-90" />
          </summary>
          <ul className="divide-y-[0.5px] divide-border">
            {[...logs].reverse().map((l) => (
              <li key={l.date} className="flex items-center justify-between py-1.5">
                <span className="text-text">{formatDate(l.date, true)}</span>
                <span className="flex items-center gap-2">
                  <span className="font-semibold text-text tabular">{formatKg(l.kg)}</span>
                  <button
                    type="button"
                    aria-label={`${formatDate(l.date)} o'lchovini o'chirish`}
                    onClick={() => deleteWeight(l.date)}
                    className="ios-press flex h-9 w-9 items-center justify-center rounded-[10px] text-muted hover:bg-[#ff453a]/14 hover:text-[#ff453a]"
                  >
                    <Trash2 aria-hidden size={16} />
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
  const [limit, setLimit] = useState(20);
  if (!sessions.length) return null;
  const reversed = [...sessions].reverse();
  const visible = reversed.slice(0, limit);
  return (
    <Card>
      <h2 className="text-[18px] font-bold tracking-[-0.015em] text-text">Tarix</h2>
      <ul className="mt-2 divide-y-[0.5px] divide-border">
        {visible.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-2 py-2.5">
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold text-text">
                {program[s.weekday] ? dayTitle(program[s.weekday]) : "Mashg'ulot"}
              </span>
              <span className="block text-[13px] text-muted tabular">
                {formatDate(s.date, true)} · {Math.round((s.endedAt - s.startedAt) / 60000)} daq · {s.sets.length} set
                {s.rpe ? ` · RPE ${s.rpe}` : ""}
                {!s.completed ? " · qisman" : ""}
              </span>
              {s.note && <span className="mt-0.5 block text-[13px] italic text-[#aeaeb2]">“{s.note}”</span>}
            </span>
            {confirmId === s.id ? (
              <div className="flex shrink-0 items-center gap-1.5">
                <Button variant="ghost" onClick={() => setConfirmId(null)} className="min-h-9 px-3 text-[13px]">
                  Bekor
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    deleteSession(s.id);
                    setConfirmId(null);
                  }}
                  className="min-h-9 px-3 text-[13px]"
                >
                  O&apos;chirish
                </Button>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Mashg'ulotni o'chirish"
                onClick={() => setConfirmId(s.id)}
                className="ios-press flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-[#ff453a]/14 hover:text-[#ff453a]"
              >
                <Trash2 aria-hidden size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {reversed.length > limit && (
        <Button className="mt-3 w-full" onClick={() => setLimit((n) => n + 20)}>
          Ko&apos;proq ko&apos;rsatish ({reversed.length - limit} ta qoldi)
        </Button>
      )}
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
        <div className="grid grid-cols-1 items-start gap-4 px-4 pb-8 lg:grid-cols-2">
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
