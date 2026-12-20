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

function useSidebar() {
  const hydrated = useHydrated();
  const collapsed = useSettings((s) => s.settings.sidebarCollapsed);
  const update = useSettings((s) => s.update);
  useEffect(() => {
    if (hydrated) document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "expanded";
  }, [hydrated, collapsed]);
  const toggle = () => {
    const next = document.documentElement.dataset.sidebar !== "collapsed";
    document.documentElement.dataset.sidebar = next ? "collapsed" : "expanded";
    update({ sidebarCollapsed: next });
  };
  return toggle;
}

/** Telefonda — iOS Tab Bar, katta ekranda (lg) — iPadOS/macOS shaffof yon menyu. Mashg'ulot ekranida yashiriladi. */
export function BottomNav() {
  const path = usePathname();
  const isActive = useActive();
  const toggleSidebar = useSidebar();
  if (path?.startsWith("/workout")) return null;
  return (
    <>
      <div aria-hidden className="h-20 lg:hidden" />
      <nav
        aria-label="Asosiy menyu"
        className="safe-bottom ios-material fixed inset-x-0 bottom-0 z-40 border-t-[0.5px] border-white/[0.14] lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-4 px-1 pt-1.5 pb-1">
          {ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`ios-press flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                    active ? "font-semibold text-[#30d158]" : "font-medium text-muted hover:text-text"
                  }`}
                >
                  <Icon aria-hidden size={23} strokeWidth={active ? 2.25 : 1.8} />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Asosiy menyu"
        className="fixed inset-y-0 left-0 z-40 hidden w-[calc(var(--sidebar-w)-1rem)] flex-col overflow-hidden border-r-[0.5px] border-white/[0.10] bg-[#121214]/92 px-3 py-5 backdrop-blur-2xl transition-[width] duration-300 lg:flex"
      >
        <Link href="/" title="Kuch" className="mb-7 flex items-center gap-3 px-1.5 sidebar-collapsed:justify-center sidebar-collapsed:px-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-b from-[#34d95e] to-[#24b84a] text-black shadow-[inset_0_0.5px_0_rgba(255,255,255,0.35)]">
            <Dumbbell aria-hidden size={21} strokeWidth={2.4} />
          </span>
          <span className="whitespace-nowrap text-[21px] font-bold tracking-[-0.02em] text-text sidebar-collapsed:sr-only">
            Kuch
          </span>
        </Link>
        <ul className="space-y-1">
          {ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  className={`ios-press flex min-h-[42px] items-center gap-3 rounded-[11px] px-3 text-[15px] transition-colors sidebar-collapsed:mx-auto sidebar-collapsed:h-11 sidebar-collapsed:w-11 sidebar-collapsed:min-h-0 sidebar-collapsed:justify-center sidebar-collapsed:px-0 ${
                    active
                      ? "bg-[#30d158]/16 font-semibold text-[#30d158]"
                      : "font-medium text-muted hover:bg-[#2c2c2e]/70 hover:text-text"
                  }`}
                >
                  <Icon aria-hidden size={20} strokeWidth={active ? 2.25 : 1.9} className="shrink-0" />
                  <span className="whitespace-nowrap sidebar-collapsed:sr-only">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-auto px-3 pb-3 text-[12px] text-muted/80 sidebar-collapsed:hidden">
          Kun Toshkent vaqti bo&apos;yicha aniqlanadi
        </p>
        <div className="border-t-[0.5px] border-white/[0.08] pt-2 sidebar-collapsed:mt-auto">
          <button
            type="button"
            onClick={toggleSidebar}
            className="ios-press flex min-h-[42px] w-full items-center gap-3 rounded-[11px] px-3 text-[14px] font-medium text-muted transition-colors hover:bg-[#2c2c2e]/70 hover:text-text sidebar-collapsed:mx-auto sidebar-collapsed:h-11 sidebar-collapsed:w-11 sidebar-collapsed:min-h-0 sidebar-collapsed:justify-center sidebar-collapsed:px-0"
          >
            <PanelLeftClose aria-hidden size={19} className="shrink-0 sidebar-collapsed:hidden" />
            <PanelLeftOpen aria-hidden size={19} className="hidden shrink-0 sidebar-collapsed:block" />
            <span className="whitespace-nowrap sidebar-collapsed:sr-only">
              <span className="sidebar-collapsed:hidden">Menyuni yig&apos;ish</span>
              <span className="hidden sidebar-collapsed:inline">Menyuni yoyish</span>
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
