"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "glass-btn-accent font-bold hover:brightness-110 active:scale-[0.98] transition-all",
  secondary: "glass-btn-secondary font-medium hover:bg-white/[0.12] active:scale-[0.98] transition-all",
  ghost: "text-text hover:bg-white/[0.08] active:scale-[0.98] transition-all",
  danger: "bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 backdrop-blur-md active:scale-[0.98] transition-all",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "md" | "lg" | "xl" }) {
  const sz =
    size === "xl"
      ? "min-h-16 px-6 text-xl short:min-h-14 lowh:min-h-14"
      : size === "lg"
      ? "min-h-14 px-5 text-lg"
      : "min-h-12 px-4 text-base";
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-2xl transition disabled:cursor-not-allowed disabled:opacity-40 ${sz} ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`glass-card rounded-3xl p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-[calc(1.5rem+env(safe-area-inset-top))] lg:pb-4 lg:pt-10">
      <div className="min-w-0">
        <h1 className="text-2xl font-black tracking-tight text-text lg:text-3xl drop-shadow-sm">{title}</h1>
        {subtitle && <p className="mt-1 text-muted text-sm sm:text-base">{subtitle}</p>}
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

/** − qiymat + boshqaruvi */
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
    ? "h-20 w-20 rounded-3xl short:h-14 short:w-14 lowh:h-16 lowh:w-16 glass-btn-secondary"
    : "h-12 w-12 rounded-2xl glass-btn-secondary";
  return (
    <div className="flex items-center justify-between gap-3" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`${label}: kamaytirish`}
        className={`${btn} flex shrink-0 items-center justify-center active:scale-95 disabled:opacity-30`}
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
      >
        <Minus aria-hidden size={big ? 36 : 22} />
      </button>
      <output
        aria-live="polite"
        className={`tabular text-center font-extrabold ${big ? "text-7xl short:text-6xl lowh:text-6xl" : "text-xl"} drop-shadow-md`}
      >
        {value}
        {suffix && <span className={`ml-1 font-medium text-muted ${big ? "text-2xl" : "text-base"}`}>{suffix}</span>}
      </output>
      <button
        type="button"
        aria-label={`${label}: oshirish`}
        className={`${btn} flex shrink-0 items-center justify-center active:scale-95 disabled:opacity-30`}
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
      >
        <Plus aria-hidden size={big ? 36 : 22} />
      </button>
    </div>
  );
}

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
    <label className={`flex min-h-14 items-center justify-between gap-4 ${disabled ? "opacity-50" : ""}`}>
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition ${
          checked ? "bg-accent shadow-[0_0_12px_rgba(34,197,94,0.4)]" : "bg-white/[0.08] border border-white/10"
        }`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
            checked ? "left-7" : "left-1"
          }`}
        />
      </button>
    </label>
  );
}

/** Modal oyna (Esc va fonni bosish bilan yopiladi). */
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md p-0 sm:items-center sm:p-4 transition-all"
      onClick={onClose}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0e131d]/90 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_24px_70px_rgba(0,0,0,0.8)] backdrop-blur-2xl outline-none sm:rounded-3xl ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <h2 className="text-xl font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Yopish"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-muted hover:text-text transition"
          >
            <X aria-hidden size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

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
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      {message && <div className="mb-6 text-muted text-base leading-relaxed">{message}</div>}
      <div className="grid grid-cols-2 gap-3">
        <Button size="lg" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button size="lg" variant={danger ? "danger" : "primary"} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-3xl bg-white/[0.05] border border-white/5 ${className}`} />;
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "warn" }) {
  const t =
    tone === "accent"
      ? "bg-accent-soft text-accent-text border border-emerald-500/25"
      : tone === "warn"
      ? "bg-warn-soft text-warn border border-amber-500/25"
      : "bg-white/[0.06] text-muted border border-white/10";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium backdrop-blur-md ${t}`}>
      {children}
    </span>
  );
}
