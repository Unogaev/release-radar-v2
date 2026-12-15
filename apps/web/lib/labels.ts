// apps/web/lib/labels.ts
// Status, button and alert wording in every offered language.
import type { CtaKind } from "./radar/cardViewModel";
import { makeTx, pick, type Lang, type Localized } from "./lang";

export type BadgeStatus =
  | "buy" | "apply" | "prepare" | "client" | "watch" | "verify" | "skip" | "risk" | "release" | "news";

const BADGE: Record<BadgeStatus, Localized> = {
  buy: { en: "BUY NOW", es: "COMPRAR YA", ru: "ПОКУПАТЬ" },
  apply: { en: "APPLY NOW", es: "PARTICIPAR", ru: "ПОДАТЬ ЗАЯВКУ" },
  prepare: { en: "PREPARE", es: "PREPARARSE", ru: "ГОТОВИТЬСЯ" },
  client: { en: "CLIENT FIRST", es: "PRIMERO CLIENTE", ru: "СНАЧАЛА КЛИЕНТ" },
  watch: { en: "WATCH", es: "SEGUIR", ru: "СЛЕДИТЬ" },
  verify: { en: "VERIFY", es: "VERIFICAR", ru: "ПРОВЕРИТЬ" },
  skip: { en: "SKIP", es: "OMITIR", ru: "ПРОПУСТИТЬ" },
  risk: { en: "RISK", es: "RIESGO", ru: "РИСК" },
  release: { en: "RELEASE", es: "LANZAMIENTO", ru: "РЕЛИЗ" },
  news: { en: "NEWS", es: "NOTICIAS", ru: "НОВОСТИ" },
};

export function badgeLabel(status: BadgeStatus, lang: Lang): string {
  return pick(lang, BADGE[status]);
}

/** Engine status (BUY_NOW, WATCH_RESTOCK, "watch"...) as visitor wording. */
export function statusLabel(status: string, lang: Lang): string {
  const v = status.toLowerCase();
  const key: BadgeStatus | null =
    v === "source_now" || v === "contact_dealer" ? null
    : v.startsWith("buy") ? "buy"
    : v.startsWith("apply") ? "apply"
    : v.startsWith("prepare") || v === "reserve_pickup" ? "prepare"
    : v.startsWith("client") ? "client"
    : v.startsWith("verify") ? "verify"
    : v.startsWith("watch") ? "watch"
    : v.startsWith("skip") ? "skip"
    : null;
  if (key) return badgeLabel(key, lang);
  const tx = makeTx(lang);
  if (v === "source_now") return tx("SOURCE NOW", "BUSCAR YA", "ИСКАТЬ СЕЙЧАС");
  if (v === "contact_dealer") return tx("CONTACT DEALER", "CONTACTAR AL DISTRIBUIDOR", "СВЯЗАТЬСЯ С ДИЛЕРОМ");
  return status.replace(/_/g, " ").toUpperCase();
}

const CTA: Record<CtaKind, Localized> = {
  buy: { en: "Buy", es: "Comprar", ru: "Купить" },
  apply: { en: "Apply", es: "Participar", ru: "Подать заявку" },
  prepare: { en: "Prepare", es: "Prepararse", ru: "Подготовиться" },
  client: { en: "Find a client", es: "Buscar cliente", ru: "Найти клиента" },
  watch: { en: "Watch", es: "Seguir", ru: "Следить" },
  remind: { en: "Remind me", es: "Recordarme", ru: "Напомнить" },
  read: { en: "Read", es: "Leer", ru: "Читать" },
};

export function ctaLabel(cta: CtaKind, lang: Lang): string {
  return pick(lang, CTA[cta]);
}

// Alerts are stored once, in Russian. They are translated when shown, so the
// history that already exists reads correctly in every language too.
const ALERT_HEADLINE: Localized[] = [
  { ru: "Новый сильный сигнал", en: "New strong signal", es: "Nueva señal fuerte" },
  { ru: "До старта около 72 часов", en: "About 72 hours to launch", es: "Faltan unas 72 horas" },
  { ru: "До старта около 24 часов", en: "About 24 hours to launch", es: "Faltan unas 24 horas" },
  { ru: "До старта около 3 часов", en: "About 3 hours to launch", es: "Faltan unas 3 horas" },
  { ru: "До старта около 1 часа", en: "About 1 hour to launch", es: "Falta cerca de 1 hora" },
  { ru: "Время старта — проверьте кнопку покупки", en: "Launch time — check the buy button", es: "Hora del lanzamiento: revisa el botón de compra" },
  { ru: "Неожиданный ресток", en: "Unexpected restock", es: "Restock inesperado" },
  { ru: "Изменилась цена или доступность", en: "Price or availability changed", es: "Cambió el precio o la disponibilidad" },
  { ru: "Ресток", en: "Restock", es: "Restock" },
  { ru: "Снижение цены", en: "Price drop", es: "Bajó el precio" },
  { ru: "Новая цена", en: "New price", es: "Precio nuevo" },
  { ru: "Обновление по сигналу", en: "Signal update", es: "Actualización de la señal" },
  { ru: "Alertyy · push работает", en: "Alertyy · push works", es: "Alertyy · las notificaciones funcionan" },
];

export function alertTitle(title: string, lang: Lang): string {
  if (lang === "ru") return title;
  const whole = ALERT_HEADLINE.find((h) => h.ru === title);
  if (whole) return pick(lang, whole);
  const i = title.indexOf(" · ");
  if (i <= 0) return title;
  const head = ALERT_HEADLINE.find((h) => h.ru === title.slice(0, i));
  return head ? pick(lang, head) + title.slice(i) : title;
}

const ALERT_FIELD: Localized[] = [
  { ru: "Действие: ", en: "Action: ", es: "Acción: " },
  { ru: "Цена: ", en: "Price: ", es: "Precio: " },
  { ru: "Магазин: ", en: "Store: ", es: "Tienda: " },
  { ru: "Время по Майами: ", en: "Miami time: ", es: "Hora de Miami: " },
];

const ALERT_SENTENCE: Localized[] = [
  {
    ru: "Критические BUY NOW, APPLY NOW и напоминания смогут приходить при закрытом сайте.",
    en: "Urgent alerts and reminders can now arrive while the site is closed.",
    es: "Las alertas urgentes y los recordatorios ya pueden llegar con el sitio cerrado.",
  },
];

export function alertBody(body: string, lang: Lang): string {
  return body
    .split("\n")
    .map((line) => {
      const sentence = ALERT_SENTENCE.find((s) => s.ru === line);
      if (sentence) return pick(lang, sentence);
      const field = ALERT_FIELD.find((f) => line.startsWith(f.ru));
      if (!field) return line;
      const value = line.slice(field.ru.length);
      const shown =
        field.ru === "Действие: " ? statusLabel(value, lang)
        : value === "уточняется" ? pick(lang, { en: "to be confirmed", es: "por confirmar", ru: value })
        : value;
      return pick(lang, field) + shown;
    })
    .join("\n");
}

export type LocalizedAlert = Record<"en" | "es" | "ru", { title: string; body: string }>;
export function localizeAlert(title: string, body: string): LocalizedAlert {
  return {
    en: { title: alertTitle(title, "en"), body: alertBody(body, "en") },
    es: { title: alertTitle(title, "es"), body: alertBody(body, "es") },
    ru: { title, body: alertBody(body, "ru") },
  };
}
