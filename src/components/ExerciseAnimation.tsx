"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play } from "lucide-react";
import type { Exercise } from "@/data/types";
import { figureFor } from "@/data/poses";
import { useOnline } from "@/lib/online";
import { loopEmbedUrl, thumbnailUrl, type YouTubeRef } from "@/lib/youtube";
import { StickFigure } from "./StickFigure";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** YouTube sarlavhasi ijro boshida shuncha vaqt ko'rinadi — shu muddat muqova bilan yopib turiladi. */
const TITLE_FADE_MS = 3500;

/**
 * Ovozsiz, cheksiz takrorlanadigan demo video. `autoplay` bo'lmasa (ro'yxatlar, kamaytirilgan harakat) —
 * avval muqova rasmi, bosilganda video: bir sahifada o'nlab pleer birdan yuklanmasin.
 *
 * YouTube tugmalari ko'rinmasligi uchun: iframe sichqoncha/teginishni qabul qilmaydi (hover paneli chiqmaydi),
 * ijro boshidagi sarlavha muqova ostida o'tadi. Teginish — iframe API orqali `playVideo` (avtoijro bloklangan bo'lsa).
 */
function LoopVideo({
  video,
  label,
  autoplay,
  className,
}: {
  video: YouTubeRef;
  label: string;
  autoplay: boolean;
  className: string;
}) {
  const [playing, setPlaying] = useState(autoplay);
  const [loaded, setLoaded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!loaded) return;
    const t = window.setTimeout(() => setRevealed(true), TITLE_FADE_MS);
    return () => window.clearTimeout(t);
  }, [loaded]);

  const play = () =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "https://www.youtube-nocookie.com");

  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_8px_32px_rgba(0,0,0,0.5)] ${className}`}
    >
      {playing ? (
        <>
          <iframe
            ref={frame}
            src={loopEmbedUrl(video)}
            title={label}
            tabIndex={-1}
            className="pointer-events-none absolute inset-0 h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
          />
          {/* Yuklanish va sarlavha vaqtida muqova; keyin silliq yo'qoladi */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl(video.id)}
            alt=""
            aria-hidden
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${revealed ? "opacity-0" : "opacity-100"}`}
          />
          <button type="button" onClick={play} aria-label={`${label}: videoni ijro etish`} className="absolute inset-0 cursor-default" />
        </>
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${label}: videoni ko'rish`} className="group absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbnailUrl(video.id)} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
          <span className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/20">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_24px_rgba(34,197,94,0.5)] transition group-active:scale-95">
              <Play aria-hidden size={30} className="ml-1" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Mashq ko'rinishi: internet bo'lsa — takrorlanadigan demo video (src/data/videos.ts).
 * Offline yoki video yo'q bo'lsa — rasm kadrlari (crossfade), ular ham bo'lmasa — SVG stick figure.
 */
export const ExerciseAnimation = memo(function ExerciseAnimation({
  exercise,
  className = "",
  eager,
  aspect = "aspect-[4/3]",
}: {
  exercise: Exercise;
  className?: string;
  /** Mashg'ulot ekranida rasm darhol yuklansin */
  eager?: boolean;
  aspect?: string;
}) {
  const loading = eager ? "eager" : "lazy";
  const reduced = useReducedMotion();
  const online = useOnline();
  const label = `${exercise.nameUz} — harakat ko'rinishi`;
  const anim = exercise.animation;

  if (exercise.video && online) {
    return <LoopVideo key={exercise.video.id} video={exercise.video} label={label} autoplay={!!eager && !reduced} className={className} />;
  }

  if (anim.type === "frames") {
    const [a, b] = anim.frames;
    if (reduced && b) {
      return (
        <div
          className={`grid grid-cols-2 gap-1.5 overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] backdrop-blur-md ${className}`}
          role="img"
          aria-label={label}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a} alt="" className="aspect-square w-full rounded-2xl object-contain bg-black/30" loading={loading} decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b} alt="" className="aspect-square w-full rounded-2xl object-contain bg-black/30" loading={loading} decoding="async" />
        </div>
      );
    }
    return (
      <div
        className={`relative ${aspect} overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-black/40 to-black/70 shadow-[0_8px_32px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] backdrop-blur-md ${className}`}
        role="img"
        aria-label={label}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a} alt="" className="absolute inset-0 h-full w-full object-contain p-1" loading={loading} decoding="async" />
        {/* Bitta kadr — ushlab turiladigan mashq (plank): harakatsiz holat */}
        {b && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b} alt="" className="frame-b absolute inset-0 h-full w-full object-contain p-1" loading={loading} decoding="async" />
        )}
      </div>
    );
  }

  const spec = figureFor(anim.component);
  if (reduced) {
    return (
      <div className={`grid grid-cols-2 gap-2 rounded-3xl border border-white/10 bg-black/40 p-2 backdrop-blur-md ${className}`}>
        <StickFigure spec={spec} still="a" label={`${label} (boshlang'ich holat)`} className="aspect-square w-full" />
        <StickFigure spec={spec} still="b" label={`${label} (yakuniy holat)`} className="aspect-square w-full" />
      </div>
    );
  }
  return (
    <div
      className={`flex ${aspect} items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-black/40 to-black/70 p-4 shadow-[0_8px_32px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.1)] backdrop-blur-md ${className}`}
    >
      <StickFigure spec={spec} label={label} className="h-full w-full max-w-[280px]" />
    </div>
  );
});
