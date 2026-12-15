"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import { pick } from "@/lib/lang";
import { Bell, CalendarDays, LayoutGrid, MoreHorizontal } from "lucide-react";

const TABS = [
  { href: "/now", label: { en: "Feed", es: "Feed", ru: "Лента" }, icon: LayoutGrid },
  { href: "/calendar", label: { en: "Calendar", es: "Calendario", ru: "Календарь" }, icon: CalendarDays },
  { href: "/notifications", label: { en: "Alerts", es: "Alertas", ru: "Алерты" }, icon: Bell },
  { href: "/menu", label: { en: "More", es: "Más", ru: "Ещё" }, icon: MoreHorizontal },
];

export function BottomNav() {
  const { lang } = useLanguage();
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5e7eb] bg-white/95 backdrop-blur sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="grid grid-cols-4">
        {TABS.map((t) => {
          const active = pathname === t.href || (t.href === "/now" && pathname === "/");
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${active ? "text-[#16a34a]" : "text-[#9ca3af]"}`}
            >
              <Icon size={20} />
              {pick(lang, t.label)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
