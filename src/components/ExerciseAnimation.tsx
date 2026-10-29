"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play } from "lucide-react";
import type { Exercise } from "@/data/types";
import { figureFor } from "@/data/poses";
import { useOnline } from "@/lib/online";
import { loopEmbedUrl, parseYTMessage, thumbnailUrl, YT_EMBED_ORIGIN, ytCommand, ytListening, type YouTubeRef } from "@/lib/youtube";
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

/** Ijro boshlangach YouTube sarlavhasi shuncha vaqt ko'rinadi — shu muddat muqova bilan yopib turiladi. */
const TITLE_FADE_MS = 3000;
/** Pleer tayyor bo'lgach shuncha vaqtda ijro boshlanmasa — avtoijro bloklangan deb hisoblanadi. */
const BLOCKED_AFTER_MS = 2500;
/** Pleer umuman javob bermasa — YouTube'ning o'z boshqaruvi qaytariladi (video hech qachon "qotib" qolmasin). */
const NO_API_FALLBACK_MS = 10000;

type LoopPhase = "loading" | "blocked" | "playing" | "fallback";

/**
 * YouTube iframe protokoli (postMessage) orqali takrorlanadigan videoni boshqarish:
 * tanishuv → onReady da ovozsiz ijro; ijro boshlangach 3 s dan keyin muqova olinadi;
 * to'xtab qolsa (tugadi/pauza) — qayta ijro; javob bo'lmasa — oddiy iframe.
 */
function useLoopPlayer(frame: React.RefObject<HTMLIFrameElement | null>) {
  const [phase, setPhase] = useState<LoopPhase>("loading");
  const [revealed, setRevealed] = useState(false);

  // onLoad'ni kutmaymiz: ba'zi brauzerlarda u kechikadi yoki kelmaydi. Tanishuv xabari pleer tayyor bo'lguncha
  // takrorlanadi, javob bo'lmasa — zaxira rejim.
  useEffect(() => {
    const send = (msg: string) => frame.current?.contentWindow?.postMessage(msg, YT_EMBED_ORIGIN);
    const timers: number[] = [];
    let ready = false;
    let heard = false;
    let playing = false;

    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = parseYTMessage(e.data);
      if (!m) return;
      heard = true;
      if (m.event === "onReady" && !ready) {
        ready = true;
        send(ytCommand("mute"));
        send(ytCommand("playVideo"));
        timers.push(window.setTimeout(() => !playing && setPhase((p) => (p === "loading" ? "blocked" : p)), BLOCKED_AFTER_MS));
      }
      if (m.state === 1 && !playing) {
        playing = true;
        setPhase("playing");
        timers.push(window.setTimeout(() => setRevealed(true), TITLE_FADE_MS));
      } else if (m.state === 0) {
        send(ytCommand("seekTo", [0, true]));
        send(ytCommand("playVideo"));
      } else if (m.state === 2 && playing) {
        send(ytCommand("playVideo"));
      }
    };
    window.addEventListener("message", onMessage);
    const handshake = window.setInterval(() => (ready ? window.clearInterval(handshake) : send(ytListening())), 250);
    timers.push(
      window.setTimeout(() => {
        if (heard) return;
        setPhase("fallback");
        setRevealed(true);
      }, NO_API_FALLBACK_MS),
    );
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearInterval(handshake);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [frame]);

  const play = () => {
    frame.current?.contentWindow?.postMessage(ytCommand("mute"), YT_EMBED_ORIGIN);
    frame.current?.contentWindow?.postMessage(ytCommand("playVideo"), YT_EMBED_ORIGIN);
  };
  return { phase, revealed, play };
}

function PlayBadge() {
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_24px_rgba(34,197,94,0.5)]">
        <Play aria-hidden size={30} className="ml-1" />
      </span>
    </span>
  );
}

/** Ijro etilayotgan takrorlanadigan video: YouTube tugmalari ko'rinmaydi (iframe teginishni olmaydi). */
function LoopFrame({ video, label }: { video: YouTubeRef; label: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const { phase, revealed, play } = useLoopPlayer(frame);
  const fallback = phase === "fallback";
  return (
    <>
      <iframe
        ref={frame}
        src={loopEmbedUrl(video)}
        title={label}
        tabIndex={fallback ? 0 : -1}
        className={`absolute inset-0 h-full w-full ${fallback ? "" : "pointer-events-none"}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {/* Yuklanish va sarlavha vaqtida muqova; video haqiqatan ijro bo'lgach silliq yo'qoladi */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${revealed ? "opacity-0" : "opacity-100"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnailUrl(video.id)} alt="" className="h-full w-full object-cover" />
        {phase === "blocked" && <PlayBadge />}
      </div>
      {!fallback && <button type="button" onClick={play} aria-label={`${label}: videoni ijro etish`} className="absolute inset-0 cursor-default" />}
    </>
  );
}

/**
 * Ovozsiz, cheksiz takrorlanadigan demo video. `autoplay` bo'lmasa (ro'yxatlar, kamaytirilgan harakat) —
 * avval muqova rasmi, bosilganda video: bir sahifada o'nlab pleer birdan yuklanmasin.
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
  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_8px_32px_rgba(0,0,0,0.5)] ${className}`}
    >
      {playing ? (
        <LoopFrame video={video} label={label} />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`${label}: videoni ko'rish`} className="group absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbnailUrl(video.id)} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
          <PlayBadge />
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
