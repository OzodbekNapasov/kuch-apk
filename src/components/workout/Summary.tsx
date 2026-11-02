"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, Clock, Dumbbell, Repeat } from "lucide-react";
import { sessionElapsed, toSessionLog, type PlayerState } from "@/engine/player";
import { newRecords } from "@/engine/stats";
import { formatClock } from "@/lib/date";
import { useActive } from "@/store/activeSession";
import { useHistory } from "@/store/history";
import { useLookup } from "@/store/program";
import { RatingButtons } from "../RatingButtons";
import { Button, Card, ConfirmDialog } from "../ui";

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="glass-card rounded-2xl p-3.5 text-center">
      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-black tabular text-text drop-shadow-sm">{value}</div>
    </div>
  );
}

export function Summary({ player }: { player: PlayerState }) {
  const router = useRouter();
  const lookup = useLookup();
  const sessions = useHistory((s) => s.sessions);
  const saveSession = useHistory((s) => s.saveSession);
  const deleteSession = useHistory((s) => s.deleteSession);
  const clear = useActive((s) => s.clear);
  const [rpe, setRpe] = useState<number | undefined>();
  const [note, setNote] = useState("");
  const [discard, setDiscard] = useState(false);

  // Xavfsiz avtomatik saqlash: foydalanuvchi "Saqlash"ni bosishni unutib brauzerni yopsa ham natija yo'qolmaydi!
  useEffect(() => {
    saveSession(toSessionLog(player, {}));
  }, [player, saveSession]);

  const log = useMemo(() => toSessionLog(player, {}), [player]);
  const mainSets = log.sets.filter((s) => lookup(s.exerciseId)?.category === "main");
  const totalReps = mainSets.reduce((n, s) => n + (s.reps ?? 0), 0);
  const records = useMemo(
    () => newRecords({ ...log, sets: mainSets }, sessions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [log, sessions],
  );
  const recordIds = Object.keys(records);
  // Bajarilgan mashqlar (qizish/cho'zilishsiz), takrorsiz — baho qo'yish uchun
  const doneIds = [...new Set(mainSets.map((s) => s.exerciseId))];

  const save = () => {
    saveSession(toSessionLog(player, { rpe, note: note.trim() || undefined }));
    clear();
    router.push("/progress");
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 px-4 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))] md:max-w-none md:px-8 lg:pt-12">
      <div className="text-center">
        <CheckCircle2 aria-hidden size={56} className="mx-auto text-accent-text" />
        <h1 className="mt-2 text-3xl font-bold">{log.completed ? "Barakalla!" : "Mashg'ulot tugatildi"}</h1>
        <p className="text-muted">{player.title}</p>
        {!log.completed && <p className="mt-1 text-sm text-warn">Mashg&apos;ulot oxirigacha bajarilmadi — bajarilgan qismi saqlanadi.</p>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat icon={<Clock aria-hidden size={16} />} label="Davomiylik" value={formatClock(sessionElapsed(player, player.endedAt ?? player.savedAt))} />
        <Stat icon={<Dumbbell aria-hidden size={16} />} label="Setlar" value={String(mainSets.length)} />
        <Stat icon={<Repeat aria-hidden size={16} />} label="Qaytarish" value={String(totalReps)} />
      </div>

      {recordIds.length > 0 && (
        <Card className="border-accent/50">
          <h2 className="flex items-center gap-2 font-bold text-accent-text">
            <Award aria-hidden /> Shaxsiy rekordlar
          </h2>
          <ul className="mt-2 space-y-1">
            {recordIds.map((id) => {
              const ex = lookup(id);
              return (
                <li key={id} className="flex justify-between gap-2">
                  <span>{ex?.nameUz ?? id}</span>
                  <span className="font-bold tabular">
                    {records[id]}
                    {ex?.measure === "time" ? " s" : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {doneIds.length > 0 && (
        <Card>
          <h2 className="font-bold">Mashqlar yoqdimi?</h2>
          <p className="mb-2 text-sm text-muted">Yoqmaganlarini keyin Dastur sahifasida almashtirishingiz mumkin.</p>
          <ul className="divide-y divide-white/5">
            {doneIds.map((id) => {
              const ex = lookup(id);
              return (
                <li key={id} className="flex min-h-14 items-center justify-between gap-3 py-1.5">
                  <span className="min-w-0 font-medium leading-tight">{ex?.nameUz ?? id}</span>
                  <RatingButtons exerciseId={id} name={ex?.nameUz ?? id} compact />
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="font-bold">Qanchalik og&apos;ir bo&apos;ldi? (RPE)</h2>
        <p className="mb-3 text-sm text-muted">1 — juda oson, 10 — maksimal kuch</p>
        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="RPE">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rpe === n}
              onClick={() => setRpe(n)}
              className={`min-h-14 rounded-2xl text-xl font-bold tabular transition ${rpe === n ? "glass-btn-accent shadow-[0_0_16px_rgba(34,197,94,0.4)]" : "glass-btn-secondary"}`}
            >
              {n}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block font-bold">Izoh</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Masalan: qalinroq rezina ishlatdim"
            className="w-full rounded-2xl border border-white/10 bg-black/40 p-3.5 text-base outline-none focus:border-accent text-text placeholder:text-muted/60 backdrop-blur-md"
          />
        </label>
      </Card>

      <div className="sticky bottom-0 z-40 -mx-4 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 bg-surface/95 backdrop-blur-xl border-t border-white/10 space-y-2 lg:-mx-8 lg:px-8 shadow-[0_-10px_30px_rgba(0,0,0,0.6)]">
        <Button variant="primary" size="xl" className="w-full text-xl font-bold py-5 shadow-[0_0_24px_rgba(34,197,94,0.35)]" onClick={save}>
          Saqlash
        </Button>
        <Button variant="ghost" className="w-full text-muted" onClick={() => setDiscard(true)}>
          Saqlamasdan chiqish
        </Button>
      </div>
      <ConfirmDialog
        open={discard}
        title="Natijalar o'chirilsinmi?"
        message="Bu mashg'ulot tarixga saqlanmaydi."
        confirmLabel="O'chirish"
        danger
        onCancel={() => setDiscard(false)}
        onConfirm={() => {
          deleteSession(player.id);
          clear();
          router.push("/");
        }}
      />
    </div>
  );
}
