"use client";

import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Play, X } from "lucide-react";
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
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#30d158] text-black shadow-lg">
        <Play aria-hidden size={26} className="ml-0.5" fill="currentColor" />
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
      className={`relative aspect-video overflow-hidden rounded-[18px] border-[0.5px] border-white/[0.08] bg-black ${className}`}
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
 * Lokal yuklab olingan MP4 demo video (`public/videos/<id>.mp4`): 100% internetsiz ishlaydi,
 * har doim avtomatik ijro bo'ladi va cheksiz takrorlanadi. Ekrandan chiqib ketsa (ro'yxatlarda)
 * batareyani tejash uchun vaqtincha to'xtaydi, ko'ringanda darhol davom etadi.
 */
function LocalVideo({
  src,
  poster,
  label,
  autoplay,
  eager,
  controls,
  cue,
  className,
  onError,
}: {
  src: string;
  poster?: string;
  label: string;
  autoplay: boolean;
  eager?: boolean;
  controls?: boolean;
  cue?: string;
  className: string;
  onError: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const fullRef = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [slow, setSlow] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el) el.playbackRate = slow ? 0.5 : 1;
    const fel = fullRef.current;
    if (fel) fel.playbackRate = slow ? 0.5 : 1;
  }, [slow, expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !autoplay) return;
    el.muted = true;
    const start = () => {
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => setBlocked(false)).catch(() => setBlocked(true));
      }
    };
    start();
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start();
        else el.pause();
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoplay, src]);

  const manualPlay = () => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    el.play()
      .then(() => setBlocked(false))
      .catch(() => {});
  };

  return (
    <>
      <div
        className={`relative aspect-video overflow-hidden rounded-[18px] border-[0.5px] border-white/[0.08] bg-black ${className}`}
      >
        <video
          ref={ref}
          src={src}
          poster={poster}
          aria-label={label}
          autoPlay={autoplay}
          loop
          muted
          playsInline
          preload={eager ? "auto" : "metadata"}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            e.currentTarget.play().catch(() => {});
          }}
          onError={(e) => {
            const code = e.currentTarget.error?.code;
            // MEDIA_ERR_ABORTED (1) — shunchaki o'tish paytidagi bekor qilingan so'rov, fayl buzilgan emas
            if (code === 3 || code === 4) onError();
          }}
          className="h-full w-full object-cover"
        />
        {(blocked || !autoplay) && (
          <button
            type="button"
            onClick={manualPlay}
            aria-label={`${label}: videoni ijro etish`}
            className="absolute inset-0 cursor-pointer"
          >
            <PlayBadge />
          </button>
        )}
        {controls && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSlow((s) => !s)}
                aria-pressed={slow}
                aria-label={slow ? "Oddiy tezlikka (1x) qaytarish" : "Sekinlashtirish (0.5x)"}
                className={`pointer-events-auto ios-press rounded-full border-[0.5px] px-2.5 py-1 text-[12px] font-bold backdrop-blur-md tabular ${
                  slow
                    ? "border-[#30d158]/50 bg-[#30d158] text-black"
                    : "border-white/15 bg-black/65 text-white hover:bg-black/80"
                }`}
              >
                {slow ? "0.5×" : "1×"}
              </button>
              {cue && (
                <span className="hidden max-w-[260px] truncate rounded-full border-[0.5px] border-white/12 bg-black/65 px-2.5 py-1 text-[11.5px] font-medium text-white/90 backdrop-blur-md sm:inline-block">
                  {cue}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Videoni to'liq ekranda ochish"
              className="pointer-events-auto ios-press flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[0.5px] border-white/15 bg-black/65 text-white backdrop-blur-md hover:bg-black/80"
            >
              <Maximize2 aria-hidden size={14} />
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="fixed inset-0 z-[95] flex flex-col justify-between bg-black/95 p-4 pt-[calc(1rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] pb-[calc(1rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] backdrop-blur-xl"
          onClick={() => setExpanded(false)}
        >
          <div className="flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
            <p className="truncate text-[16px] font-semibold text-white">{label.replace(" — harakat ko'rinishi", "")}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlow((s) => !s)}
                aria-pressed={slow}
                className={`ios-press rounded-full px-3.5 py-1.5 text-[13px] font-bold tabular ${
                  slow ? "bg-[#30d158] text-black" : "bg-[#2c2c2e] text-white"
                }`}
              >
                {slow ? "0.5× sekin" : "1× oddiy"}
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Yopish"
                className="ios-press flex h-10 w-10 items-center justify-center rounded-full bg-[#2c2c2e] text-white"
              >
                <X aria-hidden size={20} />
              </button>
            </div>
          </div>

          <div className="my-auto flex items-center justify-center py-3" onClick={(e) => e.stopPropagation()}>
            <video
              ref={fullRef}
              src={src}
              poster={poster}
              autoPlay
              loop
              muted
              playsInline
              className="max-h-[72dvh] w-full max-w-4xl rounded-[20px] border-[0.5px] border-white/12 bg-black object-contain"
            />
          </div>

          {cue ? (
            <p className="mx-auto max-w-xl rounded-[14px] bg-[#1c1c1e] px-4 py-2.5 text-center text-[14px] text-[#e5e5ea]">
              {cue}
            </p>
          ) : (
            <div />
          )}
        </div>
      )}
    </>
  );
}

/**
 * Mashq ko'rinishi:
 * 1) Lokal MP4 (`public/videos/<id>.mp4`) — internet bo'lsa ham, bo'lmasa ham lahzada ishlaydi;
 * 2) Internet bo'lsa va lokal fayl bo'lmasa — YouTube takrorlanadigan demo video;
 * 3) Aks holda — rasm kadrlari (crossfade) yoki SVG stick figure.
 */
export const ExerciseAnimation = memo(function ExerciseAnimation({
  exercise,
  className = "",
  eager,
  autoplay,
  controls,
  cue,
  aspect = "aspect-[4/3]",
}: {
  exercise: Exercise;
  className?: string;
  /** Mashg'ulot ekranida rasm/video darhol yuklansin */
  eager?: boolean;
  /** Demo videoni avtomatik ijro etish (sukut bo'yicha `eager` bilan bir xil). */
  autoplay?: boolean;
  /** 0.5x sekinlashtirish va to'liq ekran tugmalari */
  controls?: boolean;
  /** Video ostidagi qisqa texnika eslatmasi */
  cue?: string;
  aspect?: string;
}) {
  const loading = eager ? "eager" : "lazy";
  const reduced = useReducedMotion();
  const online = useOnline();
  const [localBrokenSrc, setLocalBrokenSrc] = useState<string | null>(null);
  const label = `${exercise.nameUz} — harakat ko'rinishi`;
  const anim = exercise.animation;
  const poster = anim.type === "frames" ? anim.frames[0] : undefined;

  if (exercise.localVideo && localBrokenSrc !== exercise.localVideo) {
    // Lokal MP4 fayllar yengil va internetsiz — har doim avtomatik ijro bo'lib, takrorlanib turadi
    const shouldAutoplay = (autoplay ?? true) && !reduced;
    return (
      <LocalVideo
        key={exercise.localVideo}
        src={exercise.localVideo}
        poster={poster}
        label={label}
        autoplay={shouldAutoplay}
        eager={eager}
        controls={controls}
        cue={cue}
        className={className}
        onError={() => setLocalBrokenSrc(exercise.localVideo ?? null)}
      />
    );
  }

  if (exercise.video && online) {
    const shouldAutoplay = (autoplay ?? !!eager) && !reduced;
    return <LoopVideo key={exercise.video.id} video={exercise.video} label={label} autoplay={shouldAutoplay} className={className} />;
  }

  if (anim.type === "frames") {
    const [a, b] = anim.frames;
    if (reduced && b) {
      return (
        <div
          className={`grid grid-cols-2 gap-1.5 overflow-hidden rounded-[18px] border-[0.5px] border-white/[0.08] bg-[#141416] p-1 ${className}`}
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
        className={`relative ${aspect} overflow-hidden rounded-[18px] border-[0.5px] border-white/[0.08] bg-[#141416] ${className}`}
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
      <div className={`grid grid-cols-2 gap-2 rounded-[18px] border-[0.5px] border-white/[0.08] bg-[#141416] p-2 ${className}`}>
        <StickFigure spec={spec} still="a" label={`${label} (boshlang'ich holat)`} className="aspect-square w-full" />
        <StickFigure spec={spec} still="b" label={`${label} (yakuniy holat)`} className="aspect-square w-full" />
      </div>
    );
  }
  return (
    <div
      className={`flex ${aspect} items-center justify-center overflow-hidden rounded-[18px] border-[0.5px] border-white/[0.08] bg-[#141416] p-4 ${className}`}
    >
      <StickFigure spec={spec} label={label} className="h-full w-full max-w-[280px]" />
    </div>
  );
});
