"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { localeOf, makeTx, type Lang } from "@/lib/lang";
export function formatCountdown(targetMs: number, nowMs: number, lang: Lang = "en"): string {
  const tx = makeTx(lang);
  const diff = targetMs - nowMs;
  if (diff <= 0) return tx("Started", "Ya empezó", "Началось");
  const mins = Math.floor(diff / 60000);
  if (mins < 60) {
    const s = Math.floor((diff % 60000) / 1000);
    return `${String(mins).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  const hours = Math.floor(diff / 3600000);
  if (hours < 48) {
    const m = Math.floor((diff % 3600000) / 60000);
    return tx(`in ${hours}h ${m}m`, `en ${hours} h ${m} min`, `через ${hours} ч ${m} мин`);
  }
  const days = Math.floor(diff / 86400000);
  const date = new Date(targetMs).toLocaleDateString(localeOf(lang), { month: "short", day: "numeric", timeZone: "America/New_York" });
  const time = new Date(targetMs).toLocaleTimeString(localeOf(lang), { hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone: "America/New_York" });
  return `${tx(`in ${days}d`, `en ${days} d`, `через ${days} дн`)} · ${date}, ${time}`;
}
export function Countdown({ targetAt }: { targetAt: string }) {
  const { lang } = useLanguage();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const target = new Date(targetAt).getTime();
  const urgent = target - now < 3600000 && target - now > 0;
  return (
    <span className="tabular-nums text-[12px] font-semibold" style={{ color: urgent ? "#dc2626" : "#1a1a1a" }}>
      {formatCountdown(target, now, lang)}
    </span>
  );
}
