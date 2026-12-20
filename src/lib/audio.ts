"use client";

import type { EndSignal } from "@/engine/signals";
import { nativeDuckAudio } from "@/lib/native";

/** Web Audio API bilan sintez qilingan signallar — audio fayl kerak emas. */
let ctx: AudioContext | null = null;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

/**
 * iOS Safari AudioContext'ni faqat foydalanuvchi tegishidan keyin yoqadi.
 * "Boshlash" / "Davom ettirish" tugmalarida chaqiriladi.
 */
export function unlockAudio() {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") void c.resume().catch(() => {});
  try {
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  } catch {
    /* jim o'tamiz */
  }
}

interface Note {
  /** Chastota, Hz */
  f: number;
  /** Boshlanish (signal boshidan), soniya */
  at: number;
  /** Davomiylik (so'nish bilan), soniya */
  dur: number;
  type?: OscillatorType;
  /** Nisbiy balandlik 0–1 */
  gain?: number;
}

/**
 * Notalar ketma-ketligini chaladi. Har nota — asosiy ton + oktava yuqori yumshoq ton (qo'ng'iroqqa o'xshash tembr),
 * tez kirish va eksponensial so'nish. Kompressor telefon karnayida ovozni baland va aniq qiladi (yorilib ketmasdan).
 */
function playNotes(notes: Note[], volume: number) {
  const c = getCtx();
  if (!c || volume <= 0) return;
  const totalSec = notes.reduce((m, n) => Math.max(m, n.at + n.dur), 0);
  if (totalSec > 0) nativeDuckAudio(Math.ceil((totalSec + 0.15) * 1000));
  if (c.state === "suspended") void c.resume().catch(() => {});
  try {
    const t0 = c.currentTime + 0.01;
    const master = c.createGain();
    master.gain.value = Math.min(1, volume);
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    master.connect(comp).connect(c.destination);
    for (const n of notes) {
      const start = t0 + n.at;
      const peak = n.gain ?? 0.9;
      for (const [mult, part, type] of [
        [1, 1, n.type ?? "triangle"],
        [2, 0.3, "sine"],
      ] as const) {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(n.f * mult, start);
        env.gain.setValueAtTime(0.0001, start);
        env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * part), start + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
        osc.connect(env).connect(master);
        osc.start(start);
        osc.stop(start + n.dur + 0.05);
      }
    }
  } catch {
    /* jim o'tamiz */
  }
}

/** Oxirgi 3 soniya: qisqa, keskin "tik" */
export const playCountdown = (volume: number) => playNotes([{ f: 880, at: 0, dur: 0.13, type: "square", gain: 0.45 }], volume);

const SIGNALS: Record<EndSignal, Note[]> = {
  // Boshla! — ko'tariluvchi uch nota (Do–Mi–Sol), oxirgisi cho'ziq
  go: [
    { f: 1047, at: 0, dur: 0.16 },
    { f: 1319, at: 0.13, dur: 0.16 },
    { f: 1568, at: 0.26, dur: 0.7 },
  ],
  // Vaqt tugadi — "ding-dong" qo'ng'irog'i, ikki marta
  rest: [
    { f: 1175, at: 0, dur: 0.45 },
    { f: 880, at: 0.3, dur: 0.6 },
    { f: 1175, at: 0.75, dur: 0.45 },
    { f: 880, at: 1.05, dur: 0.8 },
  ],
  // Mashg'ulot tugadi — tantanali arpedjio va akkord
  done: [
    { f: 523, at: 0, dur: 0.2 },
    { f: 659, at: 0.15, dur: 0.2 },
    { f: 784, at: 0.3, dur: 0.2 },
    { f: 1047, at: 0.45, dur: 1.1 },
    { f: 784, at: 0.45, dur: 1.1, gain: 0.5 },
    { f: 659, at: 0.45, dur: 1.1, gain: 0.4 },
  ],
};

/** Taymer tugash signali (turi — engine/signals.ts dagi endSignal) */
export const playSignal = (kind: EndSignal, volume: number) => playNotes(SIGNALS[kind], volume);

let uzVoice: SpeechSynthesisVoice | null | undefined;

/** O'zbek ovozi bormi? (speechSynthesis ovozlari asinxron yuklanadi) */
export function findUzbekVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (uzVoice) return uzVoice;
  const voices = window.speechSynthesis.getVoices();
  uzVoice = voices.find((v) => v.lang.toLowerCase().startsWith("uz")) ?? null;
  return uzVoice;
}

/** Keyingi mashq nomini o'qish — faqat o'zbek ovozi mavjud bo'lsa. */
export function speak(text: string, volume: number) {
  const voice = findUzbekVoice();
  if (!voice) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.volume = Math.max(0, Math.min(1, volume));
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* jim o'tamiz */
  }
}
