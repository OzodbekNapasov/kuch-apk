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
    <div className="flex items-center gap-3 rounded-2xl bg-warn-soft p-4 text-warn" role="status">
      <WifiOff aria-hidden />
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
  const ref = (saved ? parseYouTubeUrl(saved) : null) ?? exercise.video ?? null;

  const openVideo = () => {
    if (ref) setOpen(true);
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
          {ref ? <PlayCircle aria-hidden size={20} /> : <Search aria-hidden size={20} />}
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
          <Link2 aria-hidden size={20} />
          {!compact && (saved ? "Havola" : "Havola qo'shish")}
        </Button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={exercise.nameUz} wide>
        {!online ? (
          <OfflineNote />
        ) : ref ? (
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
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
          <span className="mb-2 block text-sm text-muted">{exercise.nameUz} uchun video havolasini joylashtiring</span>
          <input
            type="url"
            inputMode="url"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="https://youtu.be/…"
            className="min-h-14 w-full rounded-2xl border border-border bg-surface-2 px-4 text-base outline-none focus:border-accent"
          />
        </label>
        {error && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-3">
          {saved ? (
            <Button
              variant="danger"
              onClick={() => {
                setLink(exercise.id, null);
                setEditing(false);
              }}
            >
              <Trash2 aria-hidden size={18} /> O&apos;chirish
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
