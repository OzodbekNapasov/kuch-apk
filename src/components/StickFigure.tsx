"use client";

import { memo, useEffect, useMemo, useRef } from "react";

/**
 * Burchaklar: 0° — pastga, 90° — oldinga (o'ngga), 180° — yuqoriga, −90° — orqaga (chapga).
 * Hamma burchaklar mutlaq (dunyo koordinatasida). Old ko'rinishda (view: "front") 90° — figuraning chap tomoni.
 */
export type Limb = [upper: number, lower: number];
export type JointName =
  | "hip"
  | "neck"
  | "head"
  | "elbowN"
  | "handN"
  | "elbowF"
  | "handF"
  | "kneeN"
  | "ankleN"
  | "toeN"
  | "kneeF"
  | "ankleF"
  | "toeF";
export type Point = [number, number];

export interface Pose {
  /** Qaysi bo'g'im qayerda turadi (masalan, oyoq yerda): qolganlari shundan hisoblanadi. */
  anchor: { joint: JointName; at: Point };
  torso: number;
  /** Boshning tanaga nisbatan og'ishi */
  head?: number;
  arms: [Limb, Limb]; // [yaqin, uzoq]
  legs: [Limb, Limb];
  feet?: [number, number];
}

export type Prop =
  | { type: "band"; from: JointName | Point; to: JointName | Point }
  | { type: "dumbbell"; at: "handN" | "handF" }
  | { type: "wall"; x: number; top?: number }
  | { type: "block"; x: number; y: number; w: number; h: number };

export interface FigureSpec {
  a: Pose;
  b: Pose;
  view?: "side" | "front";
  /** Bir to'liq sikl (A → B → A), soniya */
  duration?: number;
  props?: Prop[];
}

const L = { torso: 50, headR: 10, upper: 28, fore: 26, thigh: 38, shin: 38, foot: 11 };
export const GROUND_Y = 186;

const rad = (d: number) => (d * Math.PI) / 180;
const step = (p: Point, angle: number, len: number): Point => [
  p[0] + Math.sin(rad(angle)) * len,
  p[1] + Math.cos(rad(angle)) * len,
];

type Joints = Record<JointName, Point>;

/** Kinematika: bo'g'imlar o'rnini hip = (0,0) dan hisoblab, keyin anchor bo'yicha suradi. */
export function computeJoints(p: Pose, hipAt?: Point): Joints {
  const hip: Point = [0, 0];
  const neck = step(hip, p.torso, L.torso);
  const head = step(neck, p.torso + (p.head ?? 0), L.headR + 3);
  const elbowN = step(neck, p.arms[0][0], L.upper);
  const handN = step(elbowN, p.arms[0][1], L.fore);
  const elbowF = step(neck, p.arms[1][0], L.upper);
  const handF = step(elbowF, p.arms[1][1], L.fore);
  const kneeN = step(hip, p.legs[0][0], L.thigh);
  const ankleN = step(kneeN, p.legs[0][1], L.shin);
  const kneeF = step(hip, p.legs[1][0], L.thigh);
  const ankleF = step(kneeF, p.legs[1][1], L.shin);
  const toeN = step(ankleN, p.feet?.[0] ?? 90, L.foot);
  const toeF = step(ankleF, p.feet?.[1] ?? 90, L.foot);
  const j: Joints = { hip, neck, head, elbowN, handN, elbowF, handF, kneeN, ankleN, toeN, kneeF, ankleF, toeF };
  const [ax, ay] = j[p.anchor.joint];
  // hip (0,0) da hisoblangani uchun siljish = hip'ning yangi o'rni
  const [dx, dy] = hipAt ?? [p.anchor.at[0] - ax, p.anchor.at[1] - ay];
  for (const k of Object.keys(j) as JointName[]) j[k] = [j[k][0] + dx, j[k][1] + dy];
  return j;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Eng qisqa yo'l bo'ylab burchak interpolatsiyasi */
const lerpAngle = (a: number, b: number, t: number) => {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
};
const lerpLimb = (a: Limb, b: Limb, t: number): Limb => [lerpAngle(a[0], b[0], t), lerpAngle(a[1], b[1], t)];

export function interpolate(a: Pose, b: Pose, t: number): Joints {
  const pose: Pose = {
    anchor: a.anchor,
    torso: lerpAngle(a.torso, b.torso, t),
    head: lerp(a.head ?? 0, b.head ?? 0, t),
    arms: [lerpLimb(a.arms[0], b.arms[0], t), lerpLimb(a.arms[1], b.arms[1], t)],
    legs: [lerpLimb(a.legs[0], b.legs[0], t), lerpLimb(a.legs[1], b.legs[1], t)],
    feet: [lerpAngle(a.feet?.[0] ?? 90, b.feet?.[0] ?? 90, t), lerpAngle(a.feet?.[1] ?? 90, b.feet?.[1] ?? 90, t)],
  };
  if (a.anchor.joint === b.anchor.joint) {
    // Bir xil tayanch bo'g'im — u aniq interpolatsiya qilingan joyda turadi (masalan, oyoq uchi yerda).
    pose.anchor = {
      joint: a.anchor.joint,
      at: [lerp(a.anchor.at[0], b.anchor.at[0], t), lerp(a.anchor.at[1], b.anchor.at[1], t)],
    };
    return computeJoints(pose);
  }
  const ha = computeJoints(a).hip;
  const hb = computeJoints(b).hip;
  return computeJoints(pose, [lerp(ha[0], hb[0], t), lerp(ha[1], hb[1], t)]);
}

const SEGMENTS: [JointName, JointName, "near" | "far" | "core"][] = [
  ["hip", "kneeF", "far"],
  ["kneeF", "ankleF", "far"],
  ["ankleF", "toeF", "far"],
  ["neck", "elbowF", "far"],
  ["elbowF", "handF", "far"],
  ["hip", "neck", "core"],
  ["hip", "kneeN", "near"],
  ["kneeN", "ankleN", "near"],
  ["ankleN", "toeN", "near"],
  ["neck", "elbowN", "near"],
  ["elbowN", "handN", "near"],
];

const FRAMES = 24;
const fmt = (n: number) => n.toFixed(1);

function usePauseOffscreen(ref: React.RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.unpauseAnimations();
      else el.pauseAnimations();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

/**
 * Umumiy chiziqli odam figurasi. A va B pozalar orasida burchak bo'yicha interpolatsiya qilinadi;
 * kadrlar oldindan hisoblanib SMIL <animate> ga beriladi — har kadrda JS ishlamaydi (batareya tejaladi),
 * ekrandan tashqarida animatsiya to'xtatiladi.
 */
export const StickFigure = memo(function StickFigure({
  spec,
  still,
  label,
  className = "",
}: {
  spec: FigureSpec;
  /** "a" | "b" — harakatsiz bitta poza (prefers-reduced-motion uchun) */
  still?: "a" | "b";
  label: string;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  usePauseOffscreen(ref);

  const frames = useMemo(() => {
    if (still) return [still === "a" ? interpolate(spec.a, spec.b, 0) : interpolate(spec.a, spec.b, 1)];
    return Array.from({ length: FRAMES + 1 }, (_, i) => {
      const t = (1 - Math.cos((2 * Math.PI * i) / FRAMES)) / 2; // 0 → 1 → 0, yumshoq
      return interpolate(spec.a, spec.b, t);
    });
  }, [spec, still]);

  const dur = `${spec.duration ?? 2.4}s`;
  const first = frames[0];
  const animated = frames.length > 1;
  const values = (fn: (j: Joints) => number) => frames.map((f) => fmt(fn(f))).join(";");
  const anim = (attr: string, fn: (j: Joints) => number) =>
    animated ? <animate attributeName={attr} values={values(fn)} dur={dur} repeatCount="indefinite" /> : null;

  const pt = (j: Joints, p: JointName | Point): Point => (typeof p === "string" ? j[p] : p);
  const farOpacity = spec.view === "front" ? 1 : 0.42;

  return (
    <svg
      ref={ref}
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className={className}
      style={{ color: "var(--figure)" }}
    >
      <line x1="8" y1={GROUND_Y} x2="192" y2={GROUND_Y} stroke="var(--border)" strokeWidth="3" strokeLinecap="round" />
      {spec.props?.map((p, i) => {
        if (p.type === "wall")
          return (
            <line key={i} x1={p.x} y1={p.top ?? 20} x2={p.x} y2={GROUND_Y} stroke="var(--border)" strokeWidth="5" strokeLinecap="round" />
          );
        if (p.type === "block")
          return <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="3" fill="var(--surface-2)" stroke="var(--border)" strokeWidth="2" />;
        return null;
      })}
      {SEGMENTS.map(([a, b, kind]) => (
        <line
          key={`${a}-${b}`}
          x1={fmt(first[a][0])}
          y1={fmt(first[a][1])}
          x2={fmt(first[b][0])}
          y2={fmt(first[b][1])}
          stroke="currentColor"
          strokeWidth={kind === "core" ? 8 : 7}
          strokeLinecap="round"
          opacity={kind === "far" ? farOpacity : 1}
        >
          {anim("x1", (j) => j[a][0])}
          {anim("y1", (j) => j[a][1])}
          {anim("x2", (j) => j[b][0])}
          {anim("y2", (j) => j[b][1])}
        </line>
      ))}
      <circle cx={fmt(first.head[0])} cy={fmt(first.head[1])} r={L.headR} fill="currentColor">
        {anim("cx", (j) => j.head[0])}
        {anim("cy", (j) => j.head[1])}
      </circle>
      {spec.props?.map((p, i) => {
        if (p.type === "band") {
          const s = pt(first, p.from);
          const e = pt(first, p.to);
          return (
            <line key={`b${i}`} x1={fmt(s[0])} y1={fmt(s[1])} x2={fmt(e[0])} y2={fmt(e[1])} stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round">
              {anim("x1", (j) => pt(j, p.from)[0])}
              {anim("y1", (j) => pt(j, p.from)[1])}
              {anim("x2", (j) => pt(j, p.to)[0])}
              {anim("y2", (j) => pt(j, p.to)[1])}
            </line>
          );
        }
        if (p.type === "dumbbell") {
          const h = first[p.at];
          return (
            <circle key={`d${i}`} cx={fmt(h[0])} cy={fmt(h[1])} r="8" fill="var(--surface-2)" stroke="var(--muted)" strokeWidth="4">
              {anim("cx", (j) => j[p.at][0])}
              {anim("cy", (j) => j[p.at][1])}
            </circle>
          );
        }
        return null;
      })}
    </svg>
  );
});
