"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { Edition } from "@/lib/radar/edition";

const CATEGORY: Record<string, { ru: string; en: string }> = {
  sneakers: { ru: "Кроссовки", en: "Sneakers" },
  streetwear: { ru: "Streetwear", en: "Streetwear" },
  watches: { ru: "Часы", en: "Watches" },
  luxury: { ru: "Luxury", en: "Luxury" },
  jewelry: { ru: "Украшения", en: "Jewelry" },
  technology: { ru: "Техника", en: "Tech" },
  tech: { ru: "Техника", en: "Tech" },
  gpu: { ru: "Видеокарты", en: "GPU" },
  cameras: { ru: "Камеры", en: "Cameras" },
  gaming: { ru: "Игры", en: "Gaming" },
  cars: { ru: "Авто", en: "Cars" },
  lego: { ru: "LEGO", en: "LEGO" },
  collectibles: { ru: "Коллекционное", en: "Collectibles" },
  fragrance: { ru: "Парфюмерия", en: "Fragrance" },
  vintage: { ru: "Винтаж", en: "Vintage" },
};

function longDate(dateKey: string, ru: boolean): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  // Noon UTC keeps the calendar day stable in any timezone.
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(ru ? "ru-RU" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function EditionView({ edition }: { edition: Edition }) {
  const { lang } = useLanguage();
  const ru = lang === "ru";
  const L = (n: Edition["notes"][number]) => (ru ? n.ru : n.en);

  return (
    <div className="bg-white text-[#1a1a1a] min-h-screen">
      <header className="border-b border-[#e5e7eb]">
        <div className="max-w-4xl mx-auto px-5 md:px-8 py-5 flex items-center justify-between">
          <Link href="/" className="font-rr-display font-extrabold text-xl tracking-tight">
            Alertyy
          </Link>
          <Link href="/" className="font-rr-mono text-[11px] uppercase tracking-[0.2em] text-[#6b7280] hover:text-[#1a1a1a]">
            ← {ru ? "На главную" : "Home"}
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 md:px-8 py-10 md:py-14">
        <div className="font-rr-mono text-[10px] uppercase tracking-[0.24em] text-[#6b7280]">
          {ru ? "Утренний выпуск" : "Morning Edition"} · {longDate(edition.dateKey, ru)}
        </div>
        <h1 className="font-rr-editorial text-4xl md:text-[56px] font-semibold leading-[1.05] mt-3">
          {ru ? "О чём пишут знатоки" : "What the experts are writing about"}
        </h1>
        <p className="text-[17px] text-[#374151] mt-5 max-w-2xl leading-relaxed">
          {ru ? edition.intro.ru : edition.intro.en}
        </p>
        <p className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#9ca3af] mt-4">
          {ru
            ? "Только темы, о которых независимо написали минимум два экспертных издания. Цифры и даты — только из их публикаций."
            : "Only topics covered by at least two independent expert outlets. Figures and dates come only from their articles."}
        </p>

        <div className="border-t-2 border-[#1a1a1a] mt-8">
          {edition.notes.length === 0 && (
            <p className="py-10 text-sm text-[#6b7280]">
              {ru ? "Сегодня сильных тем нет. Выпуск обновится, как только они появятся." : "No strong topics today. The edition refreshes as soon as they appear."}
            </p>
          )}
          {edition.notes.map((n, i) => {
            const text = L(n);
            const cat = CATEGORY[n.category];
            return (
              <article key={n.key} className="py-8 border-b border-[#e5e7eb] grid md:grid-cols-[180px_1fr] gap-5 md:gap-8">
                <div className="w-full md:w-[180px] aspect-[4/3] md:aspect-square bg-[#f3f4f6] overflow-hidden flex items-center justify-center">
                  {n.imageUrl ? (
                    <img src={n.imageUrl} alt={text.headline} className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="font-rr-mono text-2xl text-[#9ca3af]">{String(i + 1).padStart(2, "0")}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
                    {String(i + 1).padStart(2, "0")} · {cat ? (ru ? cat.ru : cat.en) : n.category}
                  </div>
                  <h2 className="font-rr-editorial text-2xl md:text-[30px] font-semibold leading-tight mt-1.5">
                    {text.headline}
                  </h2>
                  <p className="text-[15px] text-[#374151] leading-relaxed mt-3">{text.body}</p>
                  <p className="text-[14px] text-[#1a1a1a] mt-3 border-l-2 border-[#1a1a1a] pl-3">{text.buying}</p>
                  <div className="mt-4 text-[13px] text-[#6b7280]">
                    <span className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#1a1a1a] mr-2">
                      {ru ? "Источники" : "Sources"}
                    </span>
                    {n.sources.map((s, j) => (
                      <span key={`${s.name}-${j}`}>
                        {j > 0 && " · "}
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.title} className="underline decoration-[#d1d5db] hover:decoration-[#1a1a1a]">
                            {s.name}
                          </a>
                        ) : (
                          s.name
                        )}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4">
                    <Link
                      href={`/requests/new?model=${encodeURIComponent(text.headline)}`}
                      className="font-rr-mono text-[10px] uppercase tracking-[0.18em] border border-[#1a1a1a] px-4 py-2 inline-block hover:bg-[#1a1a1a] hover:text-white transition-colors"
                    >
                      {ru ? "Хочу достать →" : "I want this →"}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      <footer className="border-t-2 border-[#1a1a1a]">
        <div className="max-w-4xl mx-auto px-5 md:px-8 py-8 font-rr-display font-extrabold text-lg tracking-tight">Alertyy</div>
      </footer>
    </div>
  );
}
