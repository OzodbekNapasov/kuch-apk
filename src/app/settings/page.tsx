"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Monitor, Moon, Sun, Trash2, Upload, Volume2 } from "lucide-react";
import { CloudSyncCard } from "@/components/CloudSyncCard";
import { Button, Card, ConfirmDialog, Page, PageHeader, Skeleton, Stepper, Toggle } from "@/components/ui";
import { findUzbekVoice, playCountdown, playSignal, unlockAudio } from "@/lib/audio";
import { VIBRATION, type EndSignal } from "@/engine/signals";
import { backupFileName, makeBackup, parseBackup, type Backup } from "@/lib/backup";
import { buzz, canVibrate } from "@/lib/haptics";
import { tashkentToday } from "@/lib/date";
import { useActive } from "@/store/activeSession";
import { EMPTY_HISTORY, useHistory } from "@/store/history";
import { useHydrated } from "@/store/hydration";
import { commonRounds, useProgram } from "@/store/program";
import { useSettings } from "@/store/settings";
import { DEFAULT_PROGRAM, ROUNDS_MAX, ROUNDS_MIN } from "@/data/program";
import type { Settings } from "@/data/types";

function TimerSettings() {
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const rows: { key: keyof Settings; label: string; min: number; max: number; step: number; hint?: string }[] = [
    {
      key: "restRoundSec",
      label: "Aylanishlar orasidagi dam",
      min: 15,
      max: 300,
      step: 15,
      hint: "Standart qiymat. Blokda o'z dam vaqti belgilangan bo'lsa (Dastur sahifasida), o'sha ishlatiladi.",
    },
    {
      key: "restBlockSec",
      label: "Bloklar orasidagi dam",
      min: 30,
      max: 600,
      step: 15,
      hint: "Standart qiymat. Blokda o'z dam vaqti bo'lsa (triset — 2 daqiqa, oddiy setlar — 1,5 daqiqa), o'sha ishlatiladi.",
    },
    { key: "transitionSec", label: "Triset ichidagi o'tish", min: 0, max: 60, step: 5 },
    { key: "prepareSec", label: "Tayyorlanish (vaqtli mashqlar)", min: 0, max: 10, step: 1 },
    { key: "stretchTransitionSec", label: "Qizish/cho'zilishdagi o'tish", min: 0, max: 30, step: 5 },
  ];
  return (
    <Card>
      <h2 className="text-lg font-bold">Taymerlar</h2>
      <div className="mt-2 divide-y divide-border">
        {rows.map((r) => (
          <div key={r.key} className="py-3">
            <p className={r.hint ? "font-medium" : "mb-2 font-medium"}>{r.label}</p>
            {r.hint && <p className="mb-2 mt-0.5 text-sm text-muted">{r.hint}</p>}
            <Stepper
              label={r.label}
              value={s[r.key] as number}
              min={r.min}
              max={r.max}
              step={r.step}
              suffix="s"
              onChange={(v) => update({ [r.key]: v } as Partial<Settings>)}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

const ROUND_OPTIONS = Array.from({ length: ROUNDS_MAX - ROUNDS_MIN + 1 }, (_, i) => ROUNDS_MIN + i);

/** Barcha kunlardagi har blok uchun bir xil set / aylana soni. */
function RoundsSettings() {
  const current = useProgram((st) => commonRounds(st.program));
  const setAllRounds = useProgram((st) => st.setAllRounds);
  return (
    <Card>
      <h2 className="text-lg font-bold">Setlar soni</h2>
      <p className="mt-1 text-sm text-muted">
        Barcha kunlardagi har blok uchun set / aylana soni. Alohida blokni Dastur sahifasida o&apos;zgartirish mumkin.
      </p>
      <div
        className="mt-3 grid grid-cols-7 gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur-md"
        role="radiogroup"
        aria-label="Setlar soni"
      >
        {ROUND_OPTIONS.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={current === n}
            aria-label={`${n} set`}
            onClick={() => setAllRounds(n)}
            className={`tabular flex min-h-12 items-center justify-center rounded-xl text-lg font-bold transition-all ${
              current === n ? "glass-btn-accent shadow-[0_0_12px_rgba(34,197,94,0.3)]" : "text-muted hover:text-text hover:bg-white/[0.04]"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">
        {current == null ? "Hozir bloklarda turlicha — birini tanlasangiz, hammasi bir xil bo'ladi." : `Hozir: har blokda ${current} ta.`}{" "}
        Boshlangan mashg&apos;ulotga ta&apos;sir qilmaydi.
      </p>
    </Card>
  );
}

function SoundSettings() {
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const [hasUz, setHasUz] = useState(false);
  const [vib] = useState(() => (typeof navigator !== "undefined" ? canVibrate() : false));
  useEffect(() => {
    const check = () => setHasUz(findUzbekVoice() != null);
    check();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", check);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
    }
  }, []);

  return (
    <Card>
      <h2 className="text-lg font-bold">Ovoz va tebranish</h2>
      <div className="mt-1 divide-y divide-border">
        <Toggle label="Ovozli signallar" description="Oxirgi 3 soniyada qisqa, 0 da uzun signal" checked={s.sound} onChange={(v) => update({ sound: v })} />
        <label className={`block py-3 ${s.sound ? "" : "opacity-50"}`}>
          <span className="mb-2 flex items-center justify-between font-medium">
            Ovoz balandligi <span className="tabular text-muted">{Math.round(s.volume * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.volume}
            disabled={!s.sound}
            onChange={(e) => update({ volume: Number(e.target.value) })}
            className="h-10 w-full accent-[var(--accent)]"
          />
        </label>
        <Toggle
          label="Tebranish"
          description={vib ? "Qadam tugaganda telefon tebranadi" : "Bu qurilmada tebranish yo'q — ekran qisqa yonib-o'chadi"}
          checked={s.vibration}
          onChange={(v) => update({ vibration: v })}
        />
        <Toggle
          label="Ovozli e'lon"
          description={hasUz ? "Keyingi mashq nomini o'qib beradi" : "Qurilmada o'zbek ovozi topilmadi — o'chiq"}
          checked={s.voice && hasUz}
          disabled={!hasUz}
          onChange={(v) => update({ voice: v })}
        />
      </div>
      <p className="mt-4 mb-2 flex items-center gap-2 text-sm font-medium text-muted">
        <Volume2 aria-hidden size={16} /> Signallarni eshitib ko&apos;rish
      </p>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
        {(
          [
            ["go", "3-2-1 → Boshla"],
            ["rest", "Vaqt tugadi"],
            ["done", "Mashg'ulot tugadi"],
          ] as [EndSignal, string][]
        ).map(([kind, label]) => (
          <Button
            key={kind}
            disabled={!s.sound && !s.vibration}
            onClick={() => {
              unlockAudio();
              // Haqiqiy taymerdagidek: oxirgi 3 soniya "tik", keyin tugash signali
              const lead = kind === "done" ? 0 : 3;
              for (let i = 0; i < lead; i++) setTimeout(() => s.sound && playCountdown(s.volume), i * 1000);
              setTimeout(() => {
                if (s.sound) playSignal(kind, s.volume);
                if (s.vibration) buzz(VIBRATION[kind]);
              }, lead * 1000);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
    </Card>
  );
}

function ThemeSettings() {
  const theme = useSettings((st) => st.settings.theme);
  const update = useSettings((st) => st.update);
  const opts = [
    { k: "system", l: "Tizim", Icon: Monitor },
    { k: "dark", l: "Qorong'i", Icon: Moon },
    { k: "light", l: "Yorug'", Icon: Sun },
  ] as const;
  return (
    <Card>
      <h2 className="text-lg font-bold">Ko&apos;rinish</h2>
      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur-md" role="radiogroup" aria-label="Mavzu">
        {opts.map(({ k, l, Icon }) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={theme === k}
            onClick={() => update({ theme: k })}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold transition-all ${
              theme === k ? "glass-btn-accent shadow-[0_0_12px_rgba(34,197,94,0.3)]" : "text-muted hover:text-text hover:bg-white/[0.04]"
            }`}
          >
            <Icon aria-hidden size={18} /> {l}
          </button>
        ))}
      </div>
    </Card>
  );
}

function DataSettings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0);

  const doExport = () => {
    const backup = makeBackup({
      settings: useSettings.getState().settings,
      history: useHistory.getState(),
      program: useProgram.getState(),
    });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupFileName(tashkentToday().date);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const h = useHistory.getState();
    setMsg({ tone: "ok", text: `Eksport qilindi: ${h.sessions.length} ta mashg'ulot, ${h.bodyWeight.length} ta vazn o'lchovi.` });
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setPending(parseBackup(await f.text()));
      setMsg(null);
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Faylni o'qib bo'lmadi." });
    }
  };

  const applyImport = () => {
    if (!pending) return;
    useSettings.getState().update(pending.settings);
    useHistory.getState().replaceAll(pending.history);
    useProgram.getState().replaceAll(pending.program);
    setMsg({ tone: "ok", text: `Import qilindi: ${pending.history.sessions.length} ta mashg'ulot, ${pending.history.bodyWeight.length} ta vazn o'lchovi.` });
    setPending(null);
  };

  const clearAll = () => {
    useActive.getState().clear();
    useHistory.getState().replaceAll(EMPTY_HISTORY);
    useProgram.getState().replaceAll({ program: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), customExercises: {} });
    useSettings.getState().reset();
    setClearStep(0);
    setMsg({ tone: "ok", text: "Barcha ma'lumotlar tozalandi." });
  };

  return (
    <Card>
      <h2 className="text-lg font-bold">Ma&apos;lumotlar</h2>
      <p className="mt-1 text-sm text-muted">Hammasi faqat shu qurilmada saqlanadi. Telefon almashtirishdan oldin eksport qiling.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button onClick={doExport}>
          <Download aria-hidden size={18} /> Eksport (JSON)
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload aria-hidden size={18} /> Import
        </Button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
      {msg && (
        <p className={`mt-3 rounded-2xl p-3 text-sm ${msg.tone === "ok" ? "bg-accent-soft text-accent-text" : "bg-danger/15 text-danger"}`} role="status">
          {msg.text}
        </p>
      )}
      <Button variant="danger" className="mt-3 w-full" onClick={() => setClearStep(1)}>
        <Trash2 aria-hidden size={18} /> Hammasini tozalash
      </Button>

      <ConfirmDialog
        open={pending != null}
        title="Import qilinsinmi?"
        message={
          pending && (
            <>
              Fayldagi {pending.history.sessions.length} ta mashg&apos;ulot, {pending.history.bodyWeight.length} ta vazn o&apos;lchovi, dastur va
              sozlamalar joriy ma&apos;lumotlar <b>o&apos;rniga</b> yoziladi.
            </>
          )
        }
        confirmLabel="Import"
        onCancel={() => setPending(null)}
        onConfirm={applyImport}
      />
      <ConfirmDialog
        open={clearStep === 1}
        title="Barcha ma'lumotlar o'chirilsinmi?"
        message="Tarix, tana vazni, video havolalari, dastur o'zgarishlari va sozlamalar o'chadi."
        confirmLabel="Davom etish"
        danger
        onCancel={() => setClearStep(0)}
        onConfirm={() => setClearStep(2)}
      />
      <ConfirmDialog
        open={clearStep === 2}
        title="Ishonchingiz komilmi?"
        message="Bu amalni qaytarib bo'lmaydi. Avval eksport qilganingizga ishonch hosil qiling."
        confirmLabel="Ha, o'chirish"
        danger
        onCancel={() => setClearStep(0)}
        onConfirm={clearAll}
      />
    </Card>
  );
}

export default function SettingsPage() {
  const hydrated = useHydrated();
  return (
    <Page>
      <PageHeader title="Sozlamalar" />
      {hydrated ? (
        <div className="grid grid-cols-1 items-start gap-4 px-4 lg:grid-cols-2">
          <CloudSyncCard />
          <RoundsSettings />
          <TimerSettings />
          <SoundSettings />
          <ThemeSettings />
          <DataSettings />
          <p className="pb-2 text-center text-xs text-muted lg:col-span-2">
            Kuch · mashq rasmlari:{" "}
            <a className="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">
              free-exercise-db
            </a>{" "}
            (Unlicense)
          </p>
        </div>
      ) : (
        <div className="space-y-4 px-4">
          <Skeleton className="h-96" />
        </div>
      )}
    </Page>
  );
}
