"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Database, Download, Repeat, Timer, Trash2, Upload, Volume2 } from "lucide-react";
import { CloudSyncCard } from "@/components/CloudSyncCard";
import { Button, Card, ConfirmDialog, IosIconBadge, IosSectionHeader, Page, PageHeader, Skeleton, Stepper, Toggle } from "@/components/ui";
import { findUzbekVoice, playCountdown, playSignal, unlockAudio } from "@/lib/audio";
import { VIBRATION, type EndSignal } from "@/engine/signals";
import { backupFileName, makeBackup, parseBackup, type Backup } from "@/lib/backup";
import { disableSync, runWithoutSync } from "@/lib/cloudSync";
import { buzz, canVibrate } from "@/lib/haptics";
import { isNativeApp, syncWorkoutReminders } from "@/lib/native";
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
    <section>
      <IosSectionHeader>Taymerlar</IosSectionHeader>
      <Card>
        <div className="mb-2 flex items-center gap-3">
          <IosIconBadge tone="orange">
            <Timer size={16} strokeWidth={2.2} />
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Dam va o&apos;tish vaqtlari</span>
        </div>
        <div className="divide-y-[0.5px] divide-border">
          {rows.map((r) => (
            <div key={r.key} className="py-3 first:pt-2 last:pb-0">
              <p className={r.hint ? "text-[15px] font-medium text-text" : "mb-2 text-[15px] font-medium text-text"}>{r.label}</p>
              {r.hint && <p className="mb-2 mt-0.5 text-[13px] leading-snug text-muted">{r.hint}</p>}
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
    </section>
  );
}

const ROUND_OPTIONS = Array.from({ length: ROUNDS_MAX - ROUNDS_MIN + 1 }, (_, i) => ROUNDS_MIN + i);

/** Barcha kunlardagi har blok uchun bir xil set / aylana soni. */
function RoundsSettings() {
  const current = useProgram((st) => commonRounds(st.program));
  const setAllRounds = useProgram((st) => st.setAllRounds);
  return (
    <section>
      <IosSectionHeader>Setlar soni</IosSectionHeader>
      <Card>
        <div className="flex items-center gap-3">
          <IosIconBadge tone="green">
            <Repeat size={16} strokeWidth={2.2} />
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Har blokdagi set / aylana</span>
        </div>
        <p className="mt-2 text-[13.5px] leading-snug text-muted">
          Barcha kunlardagi har blok uchun bir xil qiymat. Alohida blokni Dastur sahifasida o&apos;zgartirish mumkin.
        </p>
        <div
          className="mt-3 grid grid-cols-7 gap-1 rounded-[12px] bg-[#2c2c2e] p-1"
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
              className={`ios-press tabular flex min-h-10 items-center justify-center rounded-[9px] text-[16px] font-semibold transition-colors ${
                current === n ? "bg-[#30d158] text-black" : "text-[#aeaeb2] hover:text-white"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[13px] text-muted">
          {current == null ? "Hozir bloklarda turlicha — birini tanlasangiz, hammasi bir xil bo'ladi." : `Hozir: har blokda ${current} ta.`}{" "}
          Boshlangan mashg&apos;ulotga ta&apos;sir qilmaydi.
        </p>
      </Card>
    </section>
  );
}

function SoundSettings() {
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const [hasUz, setHasUz] = useState(false);
  const [vib] = useState(() => (typeof navigator !== "undefined" ? canVibrate() : false));
  const previewTimers = useRef<number[]>([]);
  const clearPreview = () => {
    previewTimers.current.forEach((id) => window.clearTimeout(id));
    previewTimers.current = [];
  };
  useEffect(() => {
    const check = () => setHasUz(findUzbekVoice() != null);
    check();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", check);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", check);
        clearPreview();
      };
    }
    return clearPreview;
  }, []);

  return (
    <section>
      <IosSectionHeader>Ovoz va tebranish</IosSectionHeader>
      <Card>
        <div className="mb-2 flex items-center gap-3">
          <IosIconBadge tone="red">
            <Volume2 size={16} strokeWidth={2.2} />
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Signallar va ovoz</span>
        </div>
        <div className="divide-y-[0.5px] divide-border">
          <Toggle
            label="Ovozli signallar"
            description="Oxirgi 3 soniyada qisqa, 0 da uzun signal"
            checked={s.sound}
            onChange={(v) => update({ sound: v })}
          />
          <label className={`block py-3 ${s.sound ? "" : "opacity-50"}`}>
            <span className="mb-3 flex items-center justify-between text-[15px] text-text">
              Ovoz balandligi <span className="tabular text-[14px] text-muted">{Math.round(s.volume * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.volume}
              disabled={!s.sound}
              onChange={(e) => update({ volume: Number(e.target.value) })}
              style={{ "--slider-pct": `${Math.round(s.volume * 100)}%` } as React.CSSProperties}
              className="ios-slider w-full"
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
        <p className="mb-2 mt-4 flex items-center gap-2 text-[13px] font-medium text-muted">
          <Volume2 aria-hidden size={15} /> Signallarni eshitib ko&apos;rish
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
                clearPreview();
                unlockAudio();
                const lead = kind === "done" ? 0 : 3;
                for (let i = 0; i < lead; i++) {
                  previewTimers.current.push(
                    window.setTimeout(() => {
                      const cur = useSettings.getState().settings;
                      if (cur.sound) playCountdown(cur.volume);
                    }, i * 1000),
                  );
                }
                previewTimers.current.push(
                  window.setTimeout(() => {
                    const cur = useSettings.getState().settings;
                    if (cur.sound) playSignal(kind, cur.volume);
                    if (cur.vibration) buzz(VIBRATION[kind]);
                  }, lead * 1000),
                );
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </Card>
    </section>
  );
}

function ReminderSettings() {
  const s = useSettings((st) => st.settings);
  const update = useSettings((st) => st.update);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const native = isNativeApp();

  const apply = async (enabled: boolean, hour: number, minute: number) => {
    update({ reminderEnabled: enabled, reminderHour: hour, reminderMinute: minute });
    if (!native) return;
    const res = await syncWorkoutReminders(enabled, hour, minute);
    if (res === "scheduled") {
      setStatusMsg(
        `Du / Ch / Pa / Sh kunlari soat ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} da eslatma yoqildi.`,
      );
    } else if (res === "denied") {
      update({ reminderEnabled: false });
      setStatusMsg("Bildirishnoma ruxsati berilmadi — Android sozlamalaridan ruxsat bering.");
    } else if (res === "disabled") {
      setStatusMsg("Eslatmalar o'chirildi.");
    }
  };

  const timeValue = `${String(s.reminderHour).padStart(2, "0")}:${String(s.reminderMinute).padStart(2, "0")}`;

  return (
    <section>
      <IosSectionHeader>Eslatmalar</IosSectionHeader>
      <Card>
        <div className="mb-2 flex items-center gap-3">
          <IosIconBadge tone="blue">
            <Bell size={16} strokeWidth={2.2} />
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Mashg&apos;ulot kunlari eslatmasi</span>
        </div>
        <div className="divide-y-[0.5px] divide-border">
          <Toggle
            label="Du / Ch / Pa / Sh eslatmalari"
            description={
              native
                ? "Internetsiz ham rejadagi mashg'ulot kunlari bildirishnoma yuboradi"
                : "Offline eslatmalar Android ilova (APK) ichida ishlaydi"
            }
            checked={s.reminderEnabled}
            disabled={!native}
            onChange={(v) => void apply(v, s.reminderHour, s.reminderMinute)}
          />
          <label className={`flex min-h-12 items-center justify-between gap-4 py-3 ${s.reminderEnabled && native ? "" : "opacity-50"}`}>
            <span className="text-[15px] text-text">Eslatma vaqti</span>
            <input
              type="time"
              value={timeValue}
              disabled={!native || !s.reminderEnabled}
              onChange={(e) => {
                const [hh, mm] = e.target.value.split(":").map(Number);
                if (!Number.isNaN(hh) && !Number.isNaN(mm)) void apply(true, hh, mm);
              }}
              className="rounded-[10px] border-[0.5px] border-white/12 bg-[#2c2c2e] px-3 py-1.5 text-[15px] font-semibold text-text tabular"
            />
          </label>
        </div>
        {statusMsg && (
          <p className="mt-2 rounded-[12px] bg-[#2c2c2e] px-3 py-2 text-[13px] text-[#aeaeb2]" role="status">
            {statusMsg}
          </p>
        )}
      </Card>
    </section>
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
    // Bulutli saqlashni shu qurilmada o'chiramiz va bulutdagi nusxaga tegmasdan faqat lokal ma'lumotlarni tozalaymiz.
    disableSync();
    runWithoutSync(() => {
      useActive.getState().clear();
      useHistory.getState().replaceAll(EMPTY_HISTORY);
      useProgram.getState().replaceAll({ program: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)), customExercises: {} });
      useSettings.getState().reset();
    });
    setClearStep(0);
    setMsg({ tone: "ok", text: "Shu qurilmadagi barcha ma'lumotlar tozalandi (bulutdagi nusxa saqlanib qoldi)." });
  };

  return (
    <section>
      <IosSectionHeader>Ma&apos;lumotlar</IosSectionHeader>
      <Card>
        <div className="flex items-center gap-3">
          <IosIconBadge tone="gray">
            <Database size={16} strokeWidth={2.2} />
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Zaxira va tozalash</span>
        </div>
        <p className="mt-2 text-[13.5px] leading-snug text-muted">
          Ma&apos;lumotlarni JSON fayl sifatida zaxiralash yoki qayta yuklash. Tozalash faqat shu qurilmaga ta&apos;sir qiladi.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={doExport}>
            <Download aria-hidden size={17} /> Eksport (JSON)
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden size={17} /> Import
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        {msg && (
          <p
            className={`mt-3 rounded-[14px] p-3 text-[13.5px] ${
              msg.tone === "ok" ? "bg-[#30d158]/16 text-[#30d158]" : "bg-[#ff453a]/16 text-[#ff453a]"
            }`}
            role="status"
          >
            {msg.text}
          </p>
        )}
        <Button variant="danger" className="mt-3 w-full" onClick={() => setClearStep(1)}>
          <Trash2 aria-hidden size={17} /> Hammasini tozalash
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
          title="Shu qurilmadagi ma'lumotlar o'chirilsinmi?"
          message="Faqat shu qurilmadagi tarix, tana vazni, video havolalari, dastur o'zgarishlari va sozlamalar o'chadi (bulutdagi nusxa o'chirilmaydi)."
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
    </section>
  );
}

export default function SettingsPage() {
  const hydrated = useHydrated();
  return (
    <Page>
      <PageHeader title="Sozlamalar" />
      {hydrated ? (
        <div className="grid grid-cols-1 items-start gap-5 px-4 pb-8 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <IosSectionHeader>Bulutda saqlash</IosSectionHeader>
            <CloudSyncCard />
          </div>
          <RoundsSettings />
          <TimerSettings />
          <ReminderSettings />
          <SoundSettings />
          <DataSettings />
          <p className="pb-2 text-center text-[12px] text-muted lg:col-span-2">
            Kuch · mashq rasmlari:{" "}
            <a className="text-[#0a84ff] hover:underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">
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
