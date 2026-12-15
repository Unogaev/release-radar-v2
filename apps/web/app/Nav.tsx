"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { useIsOwner } from "@/lib/useIsOwner";
import {
  LayoutDashboard,
  Radio,
  Clock,
  Calendar,
  RadioTower,
  ShoppingBag,
  Briefcase,
  Plus,
  Newspaper,
} from "lucide-react";

const SECTIONS = [
  { href: "/now", key: "nav_command_center", icon: LayoutDashboard },
  { href: "/radar", key: "nav_live_signals", icon: Radio },
  { href: "/soon", key: "nav_upcoming", icon: Clock },
  { href: "/news", key: "nav_news", icon: Newspaper },
  { href: "/calendar", key: "nav_calendar", icon: Calendar },
  { href: "/sources", key: "nav_sources", icon: RadioTower },
  { href: "/purchases", key: "nav_purchases", icon: ShoppingBag },
  { href: "/earn", key: "nav_earn", icon: Briefcase },
] as const;

export function Nav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const owner = useIsOwner();
  const sections = SECTIONS.filter((s) => owner || s.href !== "/purchases");
  if (pathname === "/login") return null;

  return (
    <>
      <nav className="hidden md:flex md:flex-col w-60 shrink-0 border-r border-rr-frame bg-rr-bg p-4 justify-between">
        <div>
          <Link href="/" className="block font-rr-display font-extrabold text-xl tracking-tight text-rr-text mb-8 px-2">
            Alertyy
          </Link>
          <div className="space-y-0.5">
            {sections.map((s) => {
              const Icon = s.icon;
              const isActive = pathname === s.href;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-rr-surface-hi text-rr-text"
                      : "text-rr-text-dim hover:text-rr-text hover:bg-rr-surface"
                  }`}
                >
                  <Icon size={16} className={isActive ? "text-rr-accent" : ""} />
                  {t(s.key)}
                </Link>
              );
            })}
          </div>
          <Link
            href="/signals/quick"
            className="flex items-center gap-2 mt-6 px-2.5 py-2 rounded-lg text-[12px] text-rr-muted hover:text-rr-text-dim transition-colors"
          >
            <Plus size={14} />
            {t("add_signal")}
          </Link>
        </div>
      </nav>

      <nav className="md:hidden border-b border-rr-frame bg-rr-bg p-3 sticky top-0 z-20">
        <Link href="/" className="block font-rr-display font-extrabold text-lg tracking-tight text-rr-text mb-2 px-1">Alertyy</Link>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {sections.map((s) => {
            const Icon = s.icon;
            const isActive = pathname === s.href;
            return (
              <Link
                key={s.href}
                href={s.href}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap ${
                  isActive ? "bg-rr-surface-hi text-rr-text" : "bg-rr-surface text-rr-text-dim"
                }`}
              >
                <Icon size={13} className={isActive ? "text-rr-accent" : ""} />
                {t(s.key)}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
