// apps/web/lib/lang.ts
//
// Language helpers shared by server and client code (no React here).
// English is the default; Spanish and Russian are picked from the browser.
// Arabic strings stay in the dictionary but the language is not offered yet.

export type Lang = "en" | "es" | "ru" | "ar";
export const UI_LANGS = ["en", "es", "ru"] as const;
export type UiLang = (typeof UI_LANGS)[number];
export const LANG_COOKIE = "rr_lang";

/** Text in every offered language. `es` may be missing on older cached data. */
export type Localized<T = string> = { en: T; ru: T; es?: T };

export function isUiLang(v: unknown): v is UiLang {
  return typeof v === "string" && (UI_LANGS as readonly string[]).includes(v);
}

export function pick<T>(lang: Lang, v: Localized<T>): T {
  if (lang === "ru") return v.ru;
  if (lang === "es") return v.es ?? v.en;
  return v.en;
}

export type Tx = (en: string, es: string, ru: string) => string;
export function makeTx(lang: Lang): Tx {
  return (en, es, ru) => pick(lang, { en, es, ru });
}

/** Locale for dates and times. */
export function localeOf(lang: Lang): string {
  return lang === "ru" ? "ru-RU" : lang === "es" ? "es-MX" : "en-US";
}

/** First supported language in an Accept-Language header, English otherwise. */
export function langFromHeader(header: string | null | undefined): UiLang {
  const ranked = (header ?? "")
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { base: tag.toLowerCase().split("-")[0], weight: Number.isFinite(weight) ? weight : 0, i };
    })
    .filter((x) => x.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.i - b.i);
  return (ranked.find((x) => isUiLang(x.base))?.base as UiLang | undefined) ?? "en";
}
