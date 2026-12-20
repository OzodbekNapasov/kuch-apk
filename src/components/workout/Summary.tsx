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
import { CelebrationBurst } from "../CelebrationBurst";
import { Button, Card, ConfirmDialog } from "../ui";

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="ios-card rounded-[18px] p-3.5 text-center">
      <div className="flex items-center justify-center gap-1.5 text-[12px] font-medium text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-[24px] font-bold tracking-tight text-text tabular">{value}</div>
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
    <div className="mx-auto w-full max-w-xl space-y-4 px-4 pb-10 pt-[calc(1.5rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] md:max-w-2xl md:px-8 lg:pt-12">
      <CelebrationBurst active={log.completed || recordIds.length > 0} />
      <div className="step-enter text-center">
        <span className="badge-pop mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#30d158]/16 text-[#30d158]">
          <CheckCircle2 aria-hidden size={38} strokeWidth={2.2} />
        </span>
        <h1 className="mt-3 text-[30px] font-bold tracking-[-0.025em] text-text">
          {log.completed ? "Barakalla!" : "Mashg'ulot tugatildi"}
        </h1>
        <p className="mt-0.5 text-[15px] text-muted">{player.title}</p>
        {!log.completed && (
          <p className="mt-2 inline-block rounded-full bg-[#ff9f0a]/14 px-3 py-1 text-[13px] font-medium text-[#ff9f0a]">
            Mashg&apos;ulot oxirigacha bajarilmadi — bajarilgan qismi saqlanadi.
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat
          icon={<Clock aria-hidden size={15} className="text-[#30d158]" />}
          label="Davomiylik"
          value={formatClock(sessionElapsed(player, player.endedAt ?? player.savedAt))}
        />
        <Stat icon={<Dumbbell aria-hidden size={15} className="text-[#0a84ff]" />} label="Setlar" value={String(mainSets.length)} />
        <Stat icon={<Repeat aria-hidden size={15} className="text-[#ff9f0a]" />} label="Qaytarish" value={String(totalReps)} />
      </div>

      {recordIds.length > 0 && (
        <Card className="border-[#30d158]/35">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#30d158]">
            <Award aria-hidden size={19} /> Shaxsiy rekordlar
          </h2>
          <ul className="mt-2.5 divide-y-[0.5px] divide-border">
            {recordIds.map((id) => {
              const ex = lookup(id);
              return (
                <li key={id} className="flex justify-between gap-2 py-2 text-[15px]">
                  <span className="text-text">{ex?.nameUz ?? id}</span>
                  <span className="font-semibold text-[#30d158] tabular">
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
          <h2 className="text-[17px] font-semibold text-text">Mashqlar yoqdimi?</h2>
          <p className="mb-2 mt-0.5 text-[13.5px] text-muted">Yoqmaganlarini keyin Dastur sahifasida almashtirishingiz mumkin.</p>
          <ul className="divide-y-[0.5px] divide-border">
            {doneIds.map((id) => {
              const ex = lookup(id);
              return (
                <li key={id} className="flex min-h-13 items-center justify-between gap-3 py-1.5">
                  <span className="min-w-0 text-[15px] font-medium leading-tight text-text">{ex?.nameUz ?? id}</span>
                  <RatingButtons exerciseId={id} name={ex?.nameUz ?? id} compact />
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="text-[17px] font-semibold text-text">Qanchalik og&apos;ir bo&apos;ldi? (RPE)</h2>
        <p className="mb-3 mt-0.5 text-[13.5px] text-muted">1 — juda oson, 10 — maksimal kuch</p>
        <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="RPE">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rpe === n}
              onClick={() => setRpe(n)}
              className={`ios-press min-h-12 rounded-[12px] text-[18px] font-semibold tabular transition-colors ${
                rpe === n ? "bg-[#30d158] text-black" : "bg-[#2c2c2e] text-text hover:bg-[#3a3a3c]"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-[15px] font-semibold text-text">Izoh</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Masalan: qalinroq rezina ishlatdim"
            className="w-full rounded-[14px] bg-[#2c2c2e] p-3.5 text-[15px] text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#30d158]"
          />
        </label>
      </Card>

      <div className="ios-material sticky bottom-0 z-40 -mx-4 space-y-2 border-t-[0.5px] border-white/[0.12] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 md:-mx-8 md:px-8">
        <Button variant="primary" size="xl" pill className="w-full" onClick={save}>
          Saqlash
        </Button>
        <Button variant="ghost" pill className="w-full text-muted" onClick={() => setDiscard(true)}>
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
