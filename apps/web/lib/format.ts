// apps/web/lib/format.ts
import { DecisionStatus, SIMPLE_LABEL_MAP } from "@domain/decision/types";
import { localeOf, type Lang } from "./lang";

export function formatMoneyMinor(amountMinor: number, currency = "USD", lang: Lang = "ru"): string {
  return new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function formatDateEt(date: Date | string | null | undefined, lang: Lang = "ru"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return (
    new Intl.DateTimeFormat(localeOf(lang), {
      timeZone: "America/New_York",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d) + " ET"
  );
}

export const STATUS_COLOR: Record<string, string> = {
  BUY_NOW: "bg-rr-buy text-white",
  APPLY_NOW: "bg-rr-apply text-white",
  APPLY_RESERVE: "bg-rr-apply text-white",
  RESERVE_PICKUP: "bg-rr-apply text-white",
  PREPARE: "bg-rr-prepare text-white",
  CLIENT_FIRST: "bg-rr-watch-bg text-rr-watch",
  SOURCE_NOW: "bg-rr-watch-bg text-rr-watch",
  CONTACT_DEALER: "bg-rr-watch-bg text-rr-watch",
  VERIFY_IN_STORE: "bg-rr-watch-bg text-rr-watch",
  WATCH_RESTOCK: "bg-rr-watch-bg text-rr-watch",
  WATCH: "bg-rr-watch-bg text-rr-watch",
  VERIFY: "bg-rr-watch-bg text-rr-watch",
  SKIP: "bg-rr-frame text-rr-muted",
};

const SIMPLE_LABEL: Record<string, { en: string; es: string }> = {
  "КУПИТЬ": { en: "BUY", es: "COMPRAR" },
  "ПОДАТЬ ЗАЯВКУ": { en: "APPLY", es: "PARTICIPAR" },
  "ГОТОВИТЬСЯ": { en: "PREPARE", es: "PREPARARSE" },
  "СЛЕДИТЬ": { en: "WATCH", es: "SEGUIR" },
  "ПРОПУСТИТЬ": { en: "SKIP", es: "OMITIR" },
};

export function simpleLabel(status: string, lang: Lang = "ru"): string {
  const ru: string = SIMPLE_LABEL_MAP[status as DecisionStatus] ?? status;
  if (lang === "ru") return ru;
  return SIMPLE_LABEL[ru]?.[lang === "es" ? "es" : "en"] ?? ru;
}
