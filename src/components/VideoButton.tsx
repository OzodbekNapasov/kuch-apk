"use client";

import { useState } from "react";
import { Link2, PlayCircle, Search, Trash2, WifiOff } from "lucide-react";
import type { Exercise } from "@/data/types";
import { useOnline } from "@/lib/online";
import { embedUrl, parseYouTubeUrl, searchUrl } from "@/lib/youtube";
import { useHistory } from "@/store/history";
import { Button, Modal } from "./ui";

function OfflineNote() {
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-[#ff9f0a]/16 p-4 text-[14px] font-medium text-[#ff9f0a]" role="status">
      <WifiOff aria-hidden size={18} />
      Video uchun internet kerak.
    </div>
  );
}

/**
 * "To'g'ri bajarish videosi": saqlangan havola, bo'lmasa mashqning demo videosi — ilova ichida nocookie modalda (ovozli),
 * ikkalasi ham bo'lmasa — YouTube qidiruvi yangi oynada. Havolani shu yerning o'zida qo'shish/o'zgartirish mumkin.
 */
export function VideoButton({ exercise, compact }: { exercise: Exercise; compact?: boolean }) {
  const saved = useHistory((s) => s.videoLinks[exercise.id]);
  const setLink = useHistory((s) => s.setVideoLink);
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const savedRef = saved ? parseYouTubeUrl(saved) : null;
  const ref = savedRef ?? exercise.video ?? null;
  const localSrc = !savedRef ? exercise.localVideo : undefined;
  const hasAnyVideo = Boolean(localSrc || ref);

  const openVideo = () => {
    if (hasAnyVideo) setOpen(true);
    else if (online) window.open(searchUrl(exercise.nameEn), "_blank", "noopener,noreferrer");
    else setOpen(true);
  };

  const save = () => {
    const parsed = parseYouTubeUrl(draft);
    if (!parsed) {
      setError("YouTube havolasi tanilmadi. Masalan: https://youtu.be/… yoki youtube.com/watch?v=…");
      return;
    }
    setLink(exercise.id, draft.trim());
    setEditing(false);
    setError("");
  };

  return (
    <>
      <div className={`flex gap-2 ${compact ? "" : "flex-wrap"}`}>
        <Button onClick={openVideo} className={compact ? "flex-1" : "flex-1 min-w-48"} aria-label={`${exercise.nameUz}: to'g'ri bajarish videosi`}>
          {hasAnyVideo ? <PlayCircle aria-hidden size={18} /> : <Search aria-hidden size={18} />}
          {compact ? "Video" : "To'g'ri bajarish videosi"}
        </Button>
        <Button
          variant="ghost"
          aria-label={saved ? "Video havolasini o'zgartirish" : "Video havolasini qo'shish"}
          onClick={() => {
            setDraft(saved ?? "");
            setError("");
            setEditing(true);
          }}
        >
          <Link2 aria-hidden size={18} />
          {!compact && (saved ? "Havola" : "Havola qo'shish")}
        </Button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={exercise.nameUz} wide>
        {localSrc ? (
          <div className="space-y-3">
            <div className="aspect-video w-full overflow-hidden rounded-[16px] bg-black">
              <video src={localSrc} controls autoPlay loop muted playsInline className="h-full w-full object-contain" />
            </div>
            {online && exercise.video && (
              <p className="text-center text-[12px] text-muted">
                Lokal offline video ijro etilmoqda ·{" "}
                <a
                  href={`https://www.youtube.com/watch?v=${exercise.video.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0a84ff] hover:underline"
                >
                  YouTube&apos;da to&apos;liq ko&apos;rish
                </a>
              </p>
            )}
          </div>
        ) : !online ? (
          <OfflineNote />
        ) : ref ? (
          <div className="aspect-video w-full overflow-hidden rounded-[16px] bg-black">
            <iframe
              src={embedUrl(ref)}
              title={`${exercise.nameUz} — video`}
              className="h-full w-full"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : null}
      </Modal>

      <Modal open={editing} onClose={() => setEditing(false)} title="YouTube havolasi">
        <label className="block">
          <span className="mb-2 block text-[14px] text-muted">{exercise.nameUz} uchun video havolasini joylashtiring</span>
          <input
            type="url"
            inputMode="url"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="https://youtu.be/…"
            className="min-h-12 w-full rounded-[12px] bg-[#2c2c2e] px-3.5 text-[16px] text-text placeholder:text-muted outline-none focus:ring-2 focus:ring-[#30d158]"
          />
        </label>
        {error && (
          <p className="mt-2 text-[13px] text-[#ff453a]" role="alert">
            {error}
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {saved ? (
            <Button
              variant="danger"
              onClick={() => {
                setLink(exercise.id, null);
                setEditing(false);
              }}
            >
              <Trash2 aria-hidden size={17} /> O&apos;chirish
            </Button>
          ) : (
            <Button onClick={() => setEditing(false)}>Bekor qilish</Button>
          )}
          <Button variant="primary" onClick={save}>
            Saqlash
          </Button>
        </div>
      </Modal>
    </>
  );
}
