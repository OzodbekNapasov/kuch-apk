"use client";

import { useState } from "react";
import { Check, Cloud, CloudOff, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { disableSync, enableSync, joinSync, syncNow } from "@/lib/cloudSync";
import { formatSyncCode, generateSyncCode, isSyncCode, normalizeSyncCode } from "@/lib/syncCode";
import { useSync, type SyncStatus } from "@/store/sync";
import { Button, Card, ConfirmDialog } from "./ui";

/** "29.10, 22:02" (Toshkent vaqti) */
const time = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    .format(ms)
    .replace("/", ".");

function statusText(status: SyncStatus, lastSyncedAt: number | null, error: string | null): { text: string; tone: string } {
  switch (status) {
    case "off":
      return { text: "O'chiq — ma'lumotlar faqat shu qurilmada", tone: "text-muted" };
    case "syncing":
      return { text: "Sinxronlanmoqda…", tone: "text-muted" };
    case "ok":
      return { text: `Saqlandi${lastSyncedAt ? ` · ${time(lastSyncedAt)}` : ""}`, tone: "text-accent-text" };
    case "offline":
      return { text: "Internet yo'q — ulanganda o'zi sinxronlanadi", tone: "text-warn" };
    case "error":
      return { text: error ?? "Xatolik", tone: "text-danger" };
    default:
      return { text: lastSyncedAt ? `Oxirgi sinxronlash · ${time(lastSyncedAt)}` : "Kutilmoqda…", tone: "text-muted" };
  }
}

/** Sozlamalar: bulutli saqlash (Vercel) — yoqish, boshqa qurilma kodini kiritish, kodni ko'rsatish, o'chirish. */
export function CloudSyncCard() {
  const { code, status, lastSyncedAt, error } = useSync();
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState("");
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const st = statusText(status, lastSyncedAt, error);

  const tryJoin = () => {
    const c = normalizeSyncCode(draft);
    if (!isSyncCode(c)) {
      setDraftError("Kod 32 belgidan iborat bo'lishi kerak (harflar A–Z va raqamlar 2–7).");
      return;
    }
    setDraftError("");
    setJoinCode(c);
  };

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(formatSyncCode(code));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShown(true); // nusxalab bo'lmasa — kodni ko'rsatamiz, qo'lda ko'chirib olinadi
    }
  };

  return (
    <Card className="lg:col-span-2">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          {code ? <Cloud aria-hidden size={20} className="text-accent-text" /> : <CloudOff aria-hidden size={20} className="text-muted" />}
          Bulutda saqlash
        </h2>
        <p className={`text-right text-sm font-medium ${st.tone}`} role="status">
          {st.text}
        </p>
      </div>

      {!code ? (
        <div className="mt-2 space-y-4">
          <p className="text-sm text-muted">
            Mashg&apos;ulotlar tarixi, dastur, sozlamalar va baholar Vercel&apos;da (private) saqlanadi. Telefon va kompyuter bitta kod
            bilan bir xil ma&apos;lumotni ko&apos;radi; brauzer tozalansa ham yo&apos;qolmaydi. Internet bo&apos;lmasa ilova oddiy ishlayveradi.
          </p>
          <Button variant="primary" className="w-full sm:w-auto" onClick={() => void enableSync(generateSyncCode())}>
            <Cloud aria-hidden size={18} /> Bulutda saqlashni yoqish
          </Button>
          <div className="border-t border-white/10 pt-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Boshqa qurilmada yoqilganmi? O&apos;sha kodni kiriting:</span>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                  className="min-h-12 w-full rounded-2xl border border-border bg-surface-2 px-3 font-mono text-base tracking-wider"
                />
                <Button onClick={tryJoin} className="shrink-0">
                  Ulash
                </Button>
              </div>
            </label>
            {draftError && (
              <p className="mt-2 text-sm text-danger" role="alert">
                {draftError}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-2 space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium">Sinxronlash kodi — ikkinchi qurilmada shu yerga kiriting:</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-h-12 flex-1 rounded-2xl border border-border bg-surface-2 px-3 py-3 font-mono text-sm tracking-wider break-all sm:text-base">
                {shown ? formatSyncCode(code) : formatSyncCode(code).replace(/[A-Z2-7]/g, "•")}
              </code>
              <Button variant="ghost" onClick={() => setShown((v) => !v)} aria-label={shown ? "Kodni yashirish" : "Kodni ko'rsatish"}>
                {shown ? <EyeOff aria-hidden size={18} /> : <Eye aria-hidden size={18} />}
              </Button>
              <Button variant="ghost" onClick={() => void copy()}>
                {copied ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />} {copied ? "Nusxalandi" : "Nusxa olish"}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">
              Kod — ma&apos;lumotlaringiz kaliti: uni hech kimga bermang. Kod yo&apos;qolsa, bulutdagi nusxaga kirib bo&apos;lmaydi (shu qurilmadagi
              ma&apos;lumot qoladi).
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button onClick={() => void syncNow()} disabled={status === "syncing"}>
              <RefreshCw aria-hidden size={18} className={status === "syncing" ? "animate-spin" : ""} /> Hozir sinxronlash
            </Button>
            <Button variant="ghost" onClick={() => setConfirmOff(true)}>
              <CloudOff aria-hidden size={18} /> Shu qurilmada o&apos;chirish
            </Button>
          </div>
          <div className="border-t border-white/10 pt-3">
            <details className="text-sm">
              <summary className="cursor-pointer text-muted hover:text-text font-medium py-1">
                Boshqa kodga almashtirish yoki yangi kod yaratish
              </summary>
              <div className="mt-3 space-y-3">
                <Button variant="secondary" className="w-full sm:w-auto" onClick={() => void enableSync(generateSyncCode())}>
                  Yangi tasodifiy kod yaratish
                </Button>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                    className="min-h-12 w-full rounded-2xl border border-border bg-surface-2 px-3 font-mono text-base tracking-wider"
                  />
                  <Button onClick={tryJoin} className="shrink-0">
                    Kodni ulash
                  </Button>
                </div>
                {draftError && <p className="text-sm text-danger">{draftError}</p>}
              </div>
            </details>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={joinCode != null}
        title="Shu kod bilan ulansinmi?"
        message="Mashg'ulotlar tarixi va tana vazni ikkala qurilmadan birlashtiriladi. Dastur va sozlamalar bulutdagisi bilan almashtiriladi."
        confirmLabel="Ulash"
        onCancel={() => setJoinCode(null)}
        onConfirm={() => {
          if (joinCode) void joinSync(joinCode);
          setJoinCode(null);
          setDraft("");
        }}
      />
      <ConfirmDialog
        open={confirmOff}
        title="Bulutli saqlash o'chirilsinmi?"
        message="Shu qurilma endi sinxronlanmaydi. Bulutdagi nusxa va shu qurilmadagi ma'lumotlar o'chirilmaydi — kodni qayta kiritib ulanish mumkin."
        confirmLabel="O'chirish"
        danger
        onCancel={() => setConfirmOff(false)}
        onConfirm={() => {
          disableSync();
          setConfirmOff(false);
        }}
      />
    </Card>
  );
}
