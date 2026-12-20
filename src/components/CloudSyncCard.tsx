"use client";

import { useState } from "react";
import { Check, ChevronRight, Cloud, CloudOff, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { disableSync, enableSync, joinSync, syncNow } from "@/lib/cloudSync";
import { formatSyncCode, generateSyncCode, isSyncCode, normalizeSyncCode } from "@/lib/syncCode";
import { useSync, type SyncStatus } from "@/store/sync";
import { Button, Card, ConfirmDialog, IosIconBadge } from "./ui";

/** "29.10, 22:02" (Toshkent vaqti) */
const time = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    .format(ms)
    .replace("/", ".");

function statusText(status: SyncStatus, lastSyncedAt: number | null, error: string | null): { text: string; tone: string } {
  switch (status) {
    case "off":
      return { text: "O'chiq — faqat shu qurilmada", tone: "text-muted" };
    case "syncing":
      return { text: "Sinxronlanmoqda…", tone: "text-muted" };
    case "ok":
      return { text: `Saqlandi${lastSyncedAt ? ` · ${time(lastSyncedAt)}` : ""}`, tone: "text-[#30d158]" };
    case "offline":
      return { text: "Internet yo'q — ulanganda sinxronlanadi", tone: "text-[#ff9f0a]" };
    case "error":
      return { text: error ?? "Xatolik", tone: "text-[#ff453a]" };
    default:
      return { text: lastSyncedAt ? `Oxirgi sinxronlash · ${time(lastSyncedAt)}` : "Kutilmoqda…", tone: "text-muted" };
  }
}

/** Sozlamalar: bulutli saqlash (iCloud uslubida) — yoqish, boshqa qurilma kodini kiritish, kodni ko'rsatish, o'chirish. */
export function CloudSyncCard() {
  const { code, status, lastSyncedAt, error } = useSync();
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState("");
  const [joinCode, setJoinCode] = useState<string | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);
  const [confirmNewCode, setConfirmNewCode] = useState(false);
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
      setShown(true);
    }
  };

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IosIconBadge tone={code ? "blue" : "gray"}>
            {code ? <Cloud size={16} strokeWidth={2.2} /> : <CloudOff size={16} strokeWidth={2.2} />}
          </IosIconBadge>
          <span className="text-[16px] font-semibold text-text">Bulutda saqlash</span>
        </div>
        <p className={`text-right text-[13px] font-medium ${st.tone}`} role="status">
          {st.text}
        </p>
      </div>

      {!code ? (
        <div className="mt-3.5 space-y-4">
          <p className="text-[14px] leading-relaxed text-muted">
            Mashg&apos;ulotlar tarixi, dastur, sozlamalar va baholar Vercel&apos;da (private) saqlanadi. Telefon va kompyuter bitta kod
            bilan bir xil ma&apos;lumotni ko&apos;radi; brauzer tozalansa ham yo&apos;qolmaydi. Internet bo&apos;lmasa ilova oddiy ishlayveradi.
          </p>
          <Button variant="primary" className="w-full sm:w-auto" onClick={() => void enableSync(generateSyncCode())}>
            <Cloud aria-hidden size={17} /> Bulutda saqlashni yoqish
          </Button>
          <div className="border-t-[0.5px] border-border pt-4">
            <label className="block">
              <span className="mb-2 block text-[14px] font-medium text-text">Boshqa qurilmada yoqilganmi? O&apos;sha kodni kiriting:</span>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
                  className="min-h-11 w-full rounded-[12px] bg-[#2c2c2e] px-3.5 font-mono text-[14px] tracking-wider text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#0a84ff]"
                />
                <Button onClick={tryJoin} className="shrink-0">
                  Ulash
                </Button>
              </div>
            </label>
            {draftError && (
              <p className="mt-2 text-[13px] text-[#ff453a]" role="alert">
                {draftError}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3.5 space-y-4">
          <div>
            <p className="mb-2 text-[14px] font-medium text-text">Sinxronlash kodi — ikkinchi qurilmada shu yerga kiriting:</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-h-11 flex-1 rounded-[12px] bg-[#2c2c2e] px-3.5 py-2.5 font-mono text-[13.5px] tracking-wider text-text break-all sm:text-[14px]">
                {shown ? formatSyncCode(code) : formatSyncCode(code).replace(/[A-Z2-7]/g, "•")}
              </code>
              <Button variant="secondary" onClick={() => setShown((v) => !v)} aria-label={shown ? "Kodni yashirish" : "Kodni ko'rsatish"}>
                {shown ? <EyeOff aria-hidden size={17} /> : <Eye aria-hidden size={17} />}
              </Button>
              <Button variant="secondary" onClick={() => void copy()}>
                {copied ? <Check aria-hidden size={17} className="text-[#30d158]" /> : <Copy aria-hidden size={17} />}{" "}
                {copied ? "Nusxalandi" : "Nusxa olish"}
              </Button>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Kod — ma&apos;lumotlaringiz kaliti: uni hech kimga bermang. Kod yo&apos;qolsa, bulutdagi nusxaga kirib bo&apos;lmaydi (shu qurilmadagi
              ma&apos;lumot qoladi).
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button onClick={() => void syncNow()} disabled={status === "syncing"}>
              <RefreshCw aria-hidden size={17} className={status === "syncing" ? "animate-spin" : ""} /> Hozir sinxronlash
            </Button>
            <Button variant="danger" onClick={() => setConfirmOff(true)}>
              <CloudOff aria-hidden size={17} /> Shu qurilmada o&apos;chirish
            </Button>
          </div>
          <div className="border-t-[0.5px] border-border pt-3">
            <details className="group text-[14px]">
              <summary className="flex cursor-pointer items-center justify-between py-1 font-medium text-[#0a84ff] hover:opacity-85">
                <span>Boshqa kodga almashtirish yoki yangi kod yaratish</span>
                <ChevronRight
                  aria-hidden
                  size={16}
                  className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-90"
                />
              </summary>
              <div className="mt-3 space-y-3">
                <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setConfirmNewCode(true)}>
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
                    className="min-h-11 w-full rounded-[12px] bg-[#2c2c2e] px-3.5 font-mono text-[14px] tracking-wider text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#0a84ff]"
                  />
                  <Button onClick={tryJoin} className="shrink-0">
                    Kodni ulash
                  </Button>
                </div>
                {draftError && <p className="text-[13px] text-[#ff453a]">{draftError}</p>}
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
      <ConfirmDialog
        open={confirmNewCode}
        title="Yangi tasodifiy kod yaratilsinmi?"
        message="Joriy kod yangisiga almashtiriladi. Agar eski kodni nusxalab olmagan bo'lsangiz, undagi bulut nusxasiga qayta kira olmaysiz."
        confirmLabel="Yaratish"
        danger
        onCancel={() => setConfirmNewCode(false)}
        onConfirm={() => {
          setConfirmNewCode(false);
          void enableSync(generateSyncCode());
        }}
      />
    </Card>
  );
}
