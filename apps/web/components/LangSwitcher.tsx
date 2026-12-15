"use client";

import { useLanguage } from "@/lib/i18n";
import { UI_LANGS, type UiLang } from "@/lib/lang";

const NAMES: Record<UiLang, string> = { en: "English", es: "Español", ru: "Русский" };

/** EN / ES / RU. `compact` is a native select for tight headers. */
export function LangSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();
  if (compact) {
    return (
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as UiLang)}
        className="h-9 shrink-0 bg-transparent text-[12px] font-semibold text-[#1a1a1a] outline-none"
      >
        {UI_LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
      </select>
    );
  }
  return (
    <div role="group" aria-label="Language" className="flex items-center font-rr-mono text-[11px] uppercase tracking-[0.1em]">
      {UI_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          title={NAMES[l]}
          aria-label={NAMES[l]}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`px-2 py-2 ${lang === l ? "text-[#1a1a1a] underline underline-offset-4 decoration-2" : "text-[#6b7280] hover:text-[#1a1a1a]"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
