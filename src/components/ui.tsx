"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[#30d158] text-black font-semibold shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35)] hover:brightness-105 ios-press",
  secondary:
    "bg-[#2c2c2e] text-white font-medium border-[0.5px] border-white/[0.08] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.08)] hover:bg-[#3a3a3c] ios-press",
  ghost: "text-white/90 font-medium hover:bg-[#2c2c2e]/75 ios-press",
  danger:
    "bg-[#ff453a]/16 text-[#ff453a] font-semibold border-[0.5px] border-[#ff453a]/22 hover:bg-[#ff453a]/24 ios-press",
};

export function Button({
  variant = "secondary",
  size = "md",
  pill = false,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "md" | "lg" | "xl"; pill?: boolean }) {
  const sz =
    size === "xl"
      ? "min-h-[54px] px-6 text-[17px] short:min-h-12 lowh:min-h-12"
      : size === "lg"
      ? "min-h-[48px] px-5 text-[16px]"
      : "min-h-[42px] px-4 text-[15px]";
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex select-none items-center justify-center gap-2 tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-40 ${
        pill ? "rounded-full" : "rounded-[14px]"
      } ${sz} ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`ios-card rounded-[20px] p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-[calc(1.25rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] lg:pb-4 lg:pt-9">
      <div className="min-w-0">
        <h1 className="text-[30px] font-bold leading-[1.12] tracking-[-0.025em] text-text lg:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Page({ children }: { children: ReactNode }) {
  // Chap chekka yon menyu kengligiga bog'liq (globals.css: --sidebar-w, yig'ilganda kichrayadi)
  // Planshet va desktop'da brauzerning to'liq kengligi (faqat telefon kengligida ustun cheklanadi)
  return <main className="mx-auto w-full max-w-xl transition-[padding] duration-300 md:max-w-none lg:pl-[var(--sidebar-w)] lg:pr-8">{children}</main>;
}

/** iOS Settings guruhi tepasidagi muted sarlavha */
export function IosSectionHeader({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`px-4 pb-1.5 text-[13px] font-medium uppercase tracking-[0.04em] text-muted ${className}`}>
      {children}
    </h2>
  );
}

export type IosIconTone = "green" | "blue" | "orange" | "red" | "indigo" | "gray";

const ICON_BADGE_TONES: Record<IosIconTone, string> = {
  green: "bg-[#30d158] text-white",
  blue: "bg-[#0a84ff] text-white",
  orange: "bg-[#ff9f0a] text-white",
  red: "bg-[#ff453a] text-white",
  indigo: "bg-[#5e5ce6] text-white",
  gray: "bg-[#636366] text-white",
};

/** iOS Settings 28×28px rangli yumaloq-kvadrat ikona belgisi */
export function IosIconBadge({
  tone = "gray",
  children,
  className = "",
}: {
  tone?: IosIconTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.28)] ${ICON_BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Klassik Apple iOS 18 Segmented Control */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`grid w-full items-center rounded-[11px] bg-[#2c2c2e] p-[3px] border-[0.5px] border-white/[0.06] ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[34px] rounded-[8.5px] px-2.5 text-[14px] transition-all duration-200 ${
              active
                ? "border-[0.5px] border-white/[0.12] bg-[#48484a] font-semibold text-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                : "font-medium text-[#aeaeb2] hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** Apple iOS dumaloq − qiymat + stepper boshqaruvi */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  label,
  suffix,
  size = "md",
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  suffix?: string;
  size?: "md" | "xl";
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const big = size === "xl";
  const btn = big
    ? "h-15 w-15 rounded-full short:h-12 short:w-12 lowh:h-13 lowh:w-13 bg-[#2c2c2e] border-[0.5px] border-white/[0.10] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.10)] hover:bg-[#3a3a3c] text-white"
    : "h-10 w-10 rounded-full bg-[#2c2c2e] border-[0.5px] border-white/[0.08] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.08)] hover:bg-[#3a3a3c] text-white";
  return (
    <div className="flex items-center justify-between gap-3" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label}: kamaytirish`}
        className={`${btn} ios-press flex shrink-0 items-center justify-center disabled:opacity-30`}
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
      >
        <Minus aria-hidden size={big ? 26 : 18} strokeWidth={2.3} />
      </button>
      <output
        aria-live="polite"
        className={`tabular text-center font-bold tracking-tight ${big ? "text-6xl short:text-5xl lowh:text-5xl" : "text-[18px]"}`}
      >
        {value}
        {suffix && <span className={`ml-1 font-normal text-muted ${big ? "text-xl" : "text-[14px]"}`}>{suffix}</span>}
      </output>
      <button
        type="button"
        aria-label={`${label}: oshirish`}
        className={`${btn} ios-press flex shrink-0 items-center justify-center disabled:opacity-30`}
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
      >
        <Plus aria-hidden size={big ? 26 : 18} strokeWidth={2.3} />
      </button>
    </div>
  );
}

/** Asl iOS 51×31px Switch tugmasi */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex min-h-12 items-center justify-between gap-4 py-1 ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <span className="min-w-0">
        <span className="block text-[16px] font-normal text-text">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-[#30d158]" : "bg-[#39393d]"
        }`}
      >
        <span
          className={`absolute top-[2px] left-0 h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </label>
  );
}

/** iOS Sheet modal oynasi (Esc va fonni bosish bilan yopiladi). */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && prevFocus.isConnected) prevFocus.focus();
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`ios-sheet-enter max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border-[0.5px] border-white/[0.14] bg-[#1c1c1e] px-5 pt-3 pb-[calc(1.25rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] shadow-[0_24px_64px_rgba(0,0,0,0.78)] outline-none sm:rounded-[24px] sm:pt-5 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div aria-hidden className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-white/25 sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3 border-b-[0.5px] border-border pb-3">
          <h2 className="text-[19px] font-bold tracking-[-0.015em] text-text">{title}</h2>
          <button
            type="button"
            aria-label="Yopish"
            onClick={onClose}
            className="ios-press flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2c2c2e] text-muted hover:bg-[#3a3a3c] hover:text-text"
          >
            <X aria-hidden size={17} strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Asl iOS Alert dialogi (markaziy, shaffof oyna va 0.5px ajratilgan tugmalar). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Ha",
  cancelLabel = "Bekor qilish",
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && prevFocus.isConnected) prevFocus.focus();
    };
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-5"
      onClick={onCancel}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="ios-alert-enter w-full max-w-[310px] overflow-hidden rounded-[20px] border-[0.5px] border-white/[0.14] bg-[#1e1e20]/95 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl outline-none"
      >
        <div className="px-5 pt-5 pb-4 text-center">
          <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-text">{title}</h2>
          {message && <div className="mt-1.5 text-[13.5px] leading-relaxed text-[#aeaeb2]">{message}</div>}
        </div>
        <div className="grid grid-cols-2 border-t-[0.5px] border-white/[0.14] divide-x-[0.5px] divide-white/[0.14]">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] px-3 text-[16px] font-normal text-[#0a84ff] transition-colors hover:bg-white/[0.06] active:bg-white/[0.12]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[46px] px-3 text-[16px] font-semibold transition-colors hover:bg-white/[0.06] active:bg-white/[0.12] ${
              danger ? "text-[#ff453a]" : "text-[#30d158]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-[20px] bg-[#1c1c1e] ${className}`} />;
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "warn" | "blue" }) {
  const t =
    tone === "accent"
      ? "bg-[#30d158]/16 text-[#30d158]"
      : tone === "warn"
      ? "bg-[#ff9f0a]/16 text-[#ff9f0a]"
      : tone === "blue"
      ? "bg-[#0a84ff]/16 text-[#0a84ff]"
      : "bg-[#2c2c2e] text-[#aeaeb2]";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-medium ${t}`}>
      {children}
    </span>
  );
}
