"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Dumbbell, LineChart, ListChecks, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { useHydrated } from "@/store/hydration";
import { useSettings } from "@/store/settings";

const ITEMS = [
  { href: "/", label: "Bugun", Icon: Dumbbell },
  { href: "/progress", label: "Progress", Icon: LineChart },
  { href: "/program", label: "Dastur", Icon: ListChecks },
  { href: "/settings", label: "Sozlamalar", Icon: Settings },
] as const;

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" || path?.startsWith("/day") : path?.startsWith(href));
}

/**
 * Yon menyu holati: sozlamalarda saqlanadi, `<html data-sidebar>` ga qo'yiladi (CSS kenglik va yorliqlarni shundan oladi).
 * Birinchi chizishdagi qiymatni layout.tsx skripti qo'yadi — hidratsiyadan keyin store bilan sinxronlanadi.
 */
function useSidebar() {
  const hydrated = useHydrated();
  const collapsed = useSettings((s) => s.settings.sidebarCollapsed);
  const update = useSettings((s) => s.update);
  useEffect(() => {
    if (hydrated) document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "expanded";
  }, [hydrated, collapsed]);
  const toggle = () => {
    // Hidratsiyadan oldin ham to'g'ri ishlashi uchun joriy holat DOM'dan olinadi
    const next = document.documentElement.dataset.sidebar !== "collapsed";
    document.documentElement.dataset.sidebar = next ? "collapsed" : "expanded";
    update({ sidebarCollapsed: next });
  };
  return toggle;
}

/** Telefonda — pastki suzuvchi shisha menyu, katta ekranda (lg) — chap yon shisha panel (yig'iladi). Mashg'ulot ekranida yashiriladi. */
export function BottomNav() {
  const path = usePathname();
  const isActive = useActive();
  const toggleSidebar = useSidebar();
  if (path?.startsWith("/workout")) return null;
  return (
    <>
      {/* Kontent pastki menyu ostida qolmasligi uchun joy */}
      <div aria-hidden className="h-24 lg:hidden" />
      <nav
        aria-label="Asosiy menyu"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0a0e16]/80 backdrop-blur-2xl lg:hidden shadow-[0_-8px_32px_rgba(0,0,0,0.6)]"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-4 px-2 py-1">
          {ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-all rounded-2xl ${
                    active
                      ? "text-accent-text bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_12px_rgba(34,197,94,0.15)]"
                      : "text-muted hover:text-text hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon
                    aria-hidden
                    size={24}
                    strokeWidth={active ? 2.5 : 2}
                    className={active ? "drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]" : ""}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Asosiy menyu"
        className="fixed inset-y-0 left-0 z-40 hidden w-[calc(var(--sidebar-w)-1rem)] flex-col overflow-hidden border-r border-white/10 bg-[#0a0e16]/80 px-3 py-6 shadow-[8px_0_32px_rgba(0,0,0,0.5)] backdrop-blur-2xl transition-[width] duration-300 lg:flex"
      >
        <Link href="/" title="Kuch" className="mb-8 flex items-center gap-3 px-1.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 shadow-[0_0_20px_rgba(34,197,94,0.4)]">
            <Dumbbell aria-hidden size={24} strokeWidth={2.5} />
          </span>
          <span className="whitespace-nowrap text-2xl font-black tracking-tight text-text sidebar-collapsed:sr-only">Kuch</span>
        </Link>
        <ul className="space-y-1.5">
          {ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-3.5 font-semibold transition-all sidebar-collapsed:justify-center sidebar-collapsed:px-0 ${
                    active
                      ? "bg-emerald-500/15 text-accent-text border border-emerald-500/30 shadow-[0_0_16px_rgba(34,197,94,0.2)]"
                      : "text-muted hover:bg-white/[0.06] hover:text-text"
                  }`}
                >
                  <Icon
                    aria-hidden
                    size={22}
                    strokeWidth={active ? 2.5 : 2}
                    className={`shrink-0 ${active ? "drop-shadow-[0_0_6px_rgba(74,222,128,0.5)]" : ""}`}
                  />
                  <span className="whitespace-nowrap sidebar-collapsed:sr-only">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-auto px-3 pb-3 text-xs text-muted/70 sidebar-collapsed:hidden">Kun Toshkent vaqti bo&apos;yicha aniqlanadi</p>
        <button
          type="button"
          onClick={toggleSidebar}
          className="flex min-h-12 items-center gap-3 rounded-2xl px-3.5 font-semibold text-muted transition hover:bg-white/[0.06] hover:text-text sidebar-collapsed:mt-auto sidebar-collapsed:justify-center sidebar-collapsed:px-0"
        >
          <PanelLeftClose aria-hidden size={22} className="shrink-0 sidebar-collapsed:hidden" />
          <PanelLeftOpen aria-hidden size={22} className="hidden shrink-0 sidebar-collapsed:block" />
          <span className="whitespace-nowrap sidebar-collapsed:sr-only">
            <span className="sidebar-collapsed:hidden">Menyuni yig&apos;ish</span>
            <span className="hidden sidebar-collapsed:inline">Menyuni yoyish</span>
          </span>
        </button>
      </nav>
    </>
  );
}
