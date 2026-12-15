"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { DerivedSignal } from "@/lib/radar/types";
import type { Trend } from "@/lib/radar/trends";
import type { Drop } from "@/lib/radar/drops";
import { BUYERS, buyerUrl } from "@/lib/buyers";
import { LangSwitcher } from "@/components/LangSwitcher";
import { categoryLabel } from "@/lib/categories";
import { statusLabel } from "@/lib/labels";
import { localeOf, pick, type Lang, type Tx } from "@/lib/lang";

type ProofItem = {
  id: string;
  title: string;
  brand: string | null;
  model: string | null;
  updatedAt: string;
};

const PAPER = "bg-white text-[#1a1a1a]";

function agoLabel(iso: string, tx: Tx): string {
  const h = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600_000));
  if (h < 1) return tx("just now", "recién", "только что");
  if (h < 24) return tx(`${h}h ago`, `hace ${h} h`, `${h} ч назад`);
  const d = Math.round(h / 24);
  return tx(`${d}d ago`, `hace ${d} d`, `${d} дн назад`);
}


const RU_PERIOD: Record<string, string> = {
  Holiday: "Праздничный сезон", Spring: "Весна", Summer: "Лето", Fall: "Осень", Winter: "Зима",
  Early: "Начало", Late: "Конец", Mid: "Середина",
  January: "Январь", February: "Февраль", March: "Март", April: "Апрель", May: "Май", June: "Июнь",
  July: "Июль", August: "Август", September: "Сентябрь", October: "Октябрь", November: "Ноябрь", December: "Декабрь",
};
const ES_PERIOD: Record<string, string> = {
  Holiday: "Temporada navideña", Spring: "Primavera", Summer: "Verano", Fall: "Otoño", Winter: "Invierno",
  Early: "Principios de", Late: "Finales de", Mid: "Mediados de",
  January: "Enero", February: "Febrero", March: "Marzo", April: "Abril", May: "Mayo", June: "Junio",
  July: "Julio", August: "Agosto", September: "Septiembre", October: "Octubre", November: "Noviembre", December: "Diciembre",
};
function periodLabel(p: string, lang: Lang): string {
  const names = lang === "ru" ? RU_PERIOD : lang === "es" ? ES_PERIOD : null;
  if (!names) return p;
  const [w, y] = p.split(" ");
  return `${names[w] ?? w} ${y}`;
}

function dropDay(date: string, lang: Lang): { wd: string; day: string } {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  const loc = localeOf(lang);
  return {
    wd: dt.toLocaleDateString(loc, { weekday: "short", timeZone: "UTC" }).replace(".", ""),
    day: dt.toLocaleDateString(loc, { day: "numeric", month: "short", timeZone: "UTC" }).replace(".", ""),
  };
}

function DropsSection({ upcoming, expected }: { upcoming: Drop[]; expected: Drop[] }) {
  const { tx, lang } = useLanguage();
  if (upcoming.length === 0 && expected.length === 0) return null;
  const kindLabel = (k: Drop["kind"]) =>
    k === "restock" ? tx("Restock", "Restock", "Ресток") : k === "raffle" ? tx("Raffle", "Sorteo", "Raffle") : tx("Release", "Lanzamiento", "Релиз");
  return (
    <section id="drops" className="max-w-7xl mx-auto px-5 md:px-8 pt-12 md:pt-16">
      <div className="flex items-end justify-between gap-4 mb-2">
        <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold">
          {tx("Drops & anticipation", "Drops y próximos lanzamientos", "Дропы и ожидания")}
        </h2>
        <div className="hidden md:block font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280] pb-2">
          {tx("Dates as reported by outlets", "Fechas según los medios", "Даты — из публикаций изданий")}
        </div>
      </div>
      <p className="text-sm text-[#6b7280] mb-4 max-w-2xl">
        {tx(
          "Upcoming releases, restocks and raffles reported by sneaker and collectibles outlets. “N outlets” is how many independent outlets cover the drop — more means more hype.",
          "Próximos lanzamientos, restocks y sorteos de los que hablan los medios de sneakers y coleccionables. “N medios” indica cuántos medios independientes cubren el drop: cuantos más, más expectativa.",
          "Ближайшие релизы, рестоки и raffle, о которых пишут кроссовочные и коллекционные издания. «Пишут N» — сколько независимых изданий освещают дроп: чем больше, тем выше ажиотаж."
        )}
      </p>
      <div className="border-t-2 border-[#1a1a1a]">
        {upcoming.map((d) => {
          const day = dropDay(d.date!, lang);
          const hot = d.hype >= 3;
          return (
            <article key={d.key} className="grid grid-cols-[64px_1fr] md:grid-cols-[88px_72px_1fr_auto] gap-4 md:gap-6 py-5 border-b border-[#e5e7eb] items-center">
              <div className="text-center border border-[#1a1a1a] py-2">
                <div className="font-rr-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280]">{day.wd}</div>
                <div className="font-rr-editorial text-lg md:text-xl font-semibold leading-none mt-1">{day.day}</div>
              </div>
              <div className="hidden md:block w-[72px] h-[72px] bg-[#f3f4f6] overflow-hidden">
                {d.imageUrl && <img src={d.imageUrl} alt={d.label} className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" />}
              </div>
              <div className="min-w-0">
                <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
                  {kindLabel(d.kind)}
                  {hot && <span className="ml-2 text-[#1a1a1a]">· {tx("Hype", "Hype", "Ажиотаж")}</span>}
                </div>
                <h3 className="font-rr-editorial text-lg md:text-[22px] font-semibold leading-tight mt-0.5">{d.label}</h3>
                <div className="mt-1 text-[12px] text-[#6b7280]">
                  {tx(`${d.hype} outlet${d.hype > 1 ? "s" : ""}: `, `${d.hype} medio${d.hype > 1 ? "s" : ""}: `, `Пишут ${d.hype}: `)}
                  {d.sources.map((s, j) => (
                    <span key={`${s.name}-${j}`}>
                      {j > 0 && ", "}
                      {s.url ? (
                        <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.title} className="underline decoration-[#d1d5db] hover:decoration-[#1a1a1a]">{s.name}</a>
                      ) : s.name}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                href={`/requests/new?model=${encodeURIComponent(d.label)}`}
                className="col-span-2 md:col-span-1 justify-self-start md:justify-self-end font-rr-mono text-[10px] uppercase tracking-[0.18em] border border-[#1a1a1a] px-4 py-2 hover:bg-[#1a1a1a] hover:text-white transition-colors whitespace-nowrap"
              >
                {tx("I want this →", "Lo quiero →", "Хочу достать →")}
              </Link>
            </article>
          );
        })}
      </div>
      {expected.length > 0 && (
        <div className="mt-6">
          <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280] mb-2">
            {tx("Expected — exact date not announced yet", "Se esperan: aún sin fecha exacta", "Ожидаются — точная дата пока не объявлена")}
          </div>
          <ul className="grid md:grid-cols-2 gap-x-10">
            {expected.map((d) => (
              <li key={d.key} className="py-2.5 border-b border-[#e5e7eb] flex items-baseline justify-between gap-4">
                <span className="text-[15px] text-[#1a1a1a] truncate" title={d.sources[0]?.title}>{d.label}</span>
                <span className="font-rr-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280] whitespace-nowrap">
                  {periodLabel(d.period!, lang)} · {tx(`${d.hype} outl.`, `${d.hype} medio${d.hype > 1 ? "s" : ""}`, `пишут ${d.hype}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function BuyersSection() {
  const { tx, lang } = useLanguage();
  return (
    <section id="buyers" className="max-w-7xl mx-auto px-5 md:px-8 pt-12 md:pt-16">
      <div className="flex items-end justify-between gap-4 mb-2">
        <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold">
          {tx("Who buyers watch", "A quién siguen los compradores", "На кого смотрят байеры")}
        </h2>
        <div className="hidden md:block font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280] pb-2">
          {tx("Resellers · dealers · collectors", "Revendedores · distribuidores · coleccionistas", "Реселлеры · дилеры · коллекционеры")}
        </div>
      </div>
      <p className="text-sm text-[#6b7280] mb-4 max-w-2xl">
        {tx(
          "Public accounts that show what the market buys and for how much. Each one is checked against a published source.",
          "Cuentas públicas que muestran qué compra el mercado y a qué precio. Cada una se verificó con una fuente publicada.",
          "Публичные аккаунты, по которым видно, что рынок берёт и почём. Каждый аккаунт сверен с публикацией о нём."
        )}
      </p>
      <div className="border-t-2 border-[#1a1a1a] grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
        {BUYERS.map((b) => (
          <article key={b.handle} className="py-5 border-b border-[#e5e7eb]">
            <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
              {categoryLabel(b.niche, lang)} · {b.city}
            </div>
            <h3 className="font-rr-editorial text-xl font-semibold leading-tight mt-1">{b.name}</h3>
            <div className="text-[13px] text-[#1a1a1a] mt-0.5">{pick(lang, b.role)}</div>
            <p className="text-[13px] text-[#4b5563] mt-2 leading-relaxed">{pick(lang, b.why)}</p>
            <div className="mt-3 flex items-center gap-4 text-[12px]">
              <a href={buyerUrl(b)} target="_blank" rel="noopener noreferrer" className="font-rr-mono uppercase tracking-[0.16em] text-[10px] border-b border-[#1a1a1a] pb-0.5">
                @{b.handle} →
              </a>
              <a href={b.verifiedBy} target="_blank" rel="noopener noreferrer" className="text-[#9ca3af] hover:text-[#1a1a1a] underline decoration-[#e5e7eb]">
                {tx("source", "fuente", "источник")}
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function TrendsSection({ trends }: { trends: Trend[] }) {
  const { tx, lang, t } = useLanguage();
  if (trends.length === 0) return null;
  return (
    <section className="max-w-7xl mx-auto px-5 md:px-8 pt-12 md:pt-16">
      <div className="flex items-end justify-between gap-4 mb-2">
        <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold">
          {tx("What the experts are writing about", "De qué escriben los expertos", "О чём пишут знатоки")}
        </h2>
        <Link href="/edition" className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#1a1a1a] pb-2 border-b border-[#1a1a1a] whitespace-nowrap">
          {t("ed_edition")} →
        </Link>
      </div>
      <p className="text-sm text-[#6b7280] mb-4 max-w-2xl">
        {tx(
          "A topic appears here only when at least two independent expert outlets wrote about it. Shop catalogs do not count.",
          "Un tema aparece aquí solo si al menos dos medios expertos independientes escribieron sobre él. Los catálogos de tiendas no cuentan.",
          "Тема попадает сюда, только если о ней независимо написали минимум два экспертных издания. Каталоги магазинов не считаются."
        )}
      </p>
      <div className="border-t-2 border-[#1a1a1a] grid md:grid-cols-2 gap-x-10">
        {trends.map((tr, i) => {
          return (
            <article key={tr.key} className="grid grid-cols-[auto_1fr] gap-4 py-6 border-b border-[#e5e7eb] items-start">
              <div className="w-[88px] h-[88px] md:w-[104px] md:h-[104px] overflow-hidden bg-[#f3f4f6] flex items-center justify-center">
                {tr.imageUrl ? (
                  <img src={tr.imageUrl} alt={tr.label} className="w-full h-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-rr-mono text-[22px] text-[#9ca3af]">{String(i + 1).padStart(2, "0")}</span>
                )}
              </div>
              <div className="min-w-0">
                <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
                  {categoryLabel(tr.category, lang)} · {agoLabel(tr.latestAt, tx)}
                </div>
                <h3 className="font-rr-editorial text-xl md:text-[24px] font-semibold leading-tight mt-1">
                  {tr.label}
                </h3>
                <div className="mt-2 text-[13px] text-[#6b7280]">
                  <span className="font-medium text-[#1a1a1a]">
                    {tx(`${tr.sourceCount} outlets:`, `${tr.sourceCount} medios:`, `Пишут ${tr.sourceCount}:`)}
                  </span>{" "}
                  {tr.mentions.map((m, j) => (
                    <span key={`${m.source}-${j}`}>
                      {j > 0 && ", "}
                      {m.url ? (
                        <a href={m.url} target="_blank" rel="noopener noreferrer" title={m.title} className="underline decoration-[#d1d5db] hover:decoration-[#1a1a1a]">
                          {m.source}
                        </a>
                      ) : (
                        m.source
                      )}
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 text-[13px] text-[#4b5563] line-clamp-2">«{tr.mentions[0]?.title}»</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-rr-mono text-[10px] uppercase tracking-[0.24em] text-[#6b7280]">
      {children}
    </div>
  );
}

export function EditorialHome({
  signals,
  tickerSignals,
  openCount,
  proof,
  today,
  trends = [],
  drops = { upcoming: [], expected: [] },
}: {
  trends?: Trend[];
  drops?: { upcoming: Drop[]; expected: Drop[] };
  signals: DerivedSignal[];
  tickerSignals: DerivedSignal[];
  openCount: number;
  proof: ProofItem[];
  /** YYYY-MM-DD in Miami. */
  today: string;
}) {
  const { t, tx, lang } = useLanguage();
  const [ty, tm, td] = today.split("-").map(Number);
  const todayLabel = new Date(Date.UTC(ty, tm - 1, td, 12)).toLocaleDateString(localeOf(lang), {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  const router = useRouter();
  const [q, setQ] = useState("");

  const ask = () => {
    router.push(q.trim() ? `/now/add?q=${encodeURIComponent(q.trim())}` : "/now/add");
  };

  const runnerUrl = (s: DerivedSignal) => {
    const params = new URLSearchParams();
    if (s.brand && s.brand !== "—") params.set("brand", s.brand);
    if (s.model && s.model !== "—") params.set("model", s.model);
    const sku =
      s.sku && s.sku !== "—" ? s.sku : s.reference && s.reference !== "—" ? s.reference : "";
    if (sku) params.set("sku", sku);
    if (s.retail != null) params.set("price", String(s.retail));
    if (s.primaryUrl) params.set("url", s.primaryUrl);
    return `/requests/new?${params.toString()}`;
  };

  const dedupeName = (s: DerivedSignal) => { const brand = s.brand && s.brand !== "—" ? s.brand : ""; const model = s.model && s.model !== "—" ? s.model : ""; if (brand && model.toLowerCase().startsWith(brand.toLowerCase())) return model; return [brand, model].filter(Boolean).join(" "); };
  const tickerItems = tickerSignals
    .map((s) => {
      
      const price = s.retail != null ? ` · $${s.retail}` : "";
      return `${dedupeName(s)}${price}`.trim();
    })
    .filter(Boolean);

  return (
    <div className={`${PAPER} min-h-screen`}>
      <style>{`
        @keyframes rr-ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .rr-ticker-track { display: inline-flex; white-space: nowrap; animation: rr-ticker 45s linear infinite; }
        .rr-ticker-track:hover { animation-play-state: paused; }
      `}</style>

      {/* MASTHEAD */}
      <header className="border-b border-[#e5e7eb]">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="flex items-center justify-between py-5">
            <Link href="/" className="font-rr-display font-extrabold text-xl tracking-tight">
              Alertyy
            </Link>
            <nav className="hidden sm:flex items-center gap-8 font-rr-mono text-[11px] uppercase tracking-[0.2em]">
              <Link href="/now" className="border-b-2 border-[#1a1a1a] pb-1">
                {t("ed_tab_discover")}
              </Link>
              <span className="text-[#9ca3af] cursor-default" title={tx("Soon", "Próximamente", "Скоро")}>
                {t("ed_tab_local")}
              </span>
              <Link href="/earn" className="text-[#6b7280] hover:text-[#1a1a1a] pb-1">
                {t("ed_tab_earn")}
              </Link>
            </nav>
            <div className="flex items-center gap-5">
              <div className="hidden lg:flex items-center gap-2 font-rr-mono text-[11px] uppercase tracking-[0.18em]">
                <span className="inline-block w-2 h-2 rounded-full bg-[#1a1a1a] animate-pulse" />
                {t("ed_masthead_market")}
              </div>
              <LangSwitcher />
            </div>
          </div>
          <div className="sm:hidden flex items-center gap-6 pb-4 font-rr-mono text-[11px] uppercase tracking-[0.2em]">
            <Link href="/now" className="border-b-2 border-[#1a1a1a] pb-0.5">
              {t("ed_tab_discover")}
            </Link>
            <span className="text-[#9ca3af]">{t("ed_tab_local")}</span>
            <Link href="/earn" className="text-[#6b7280]">
              {t("ed_tab_earn")}
            </Link>
          </div>
          <div className="border-t border-[#e5e7eb] py-2 flex items-center justify-between gap-4 font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280]">
            <span>{todayLabel}</span>
            <Link href="/edition" className="whitespace-nowrap hover:text-[#1a1a1a] underline decoration-[#d1d5db] underline-offset-4">
              {t("ed_edition")} →
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 pt-10 md:pt-16 pb-12 md:pb-16">
        <div className="grid md:grid-cols-[1fr_1.6fr_1fr] gap-10 md:gap-8">
          <div>
            <Kicker>{t("ed_access_kicker")}</Kicker>
            <h2 className="font-rr-editorial text-4xl md:text-[44px] leading-[1.08] mt-5 font-semibold">
              {t("ed_tagline_a")}
              <br />
              {t("ed_tagline_b")}
              <br />
              {t("ed_tagline_c")}
            </h2>
            <p className="text-[13px] text-[#6b7280] mt-5 leading-relaxed max-w-[240px]">
              {t("ed_tagline_sub")}
            </p>
          </div>

          <div className="md:border-l md:border-r border-[#e5e7eb] md:px-8">
            <Kicker>{t("ed_ask_kicker")}</Kicker>
            <h1 className="font-rr-editorial text-[42px] md:text-[64px] leading-[1.02] mt-4 font-semibold">
              {t("ed_ask_headline")}
            </h1>
            <div className="mt-8 flex items-center gap-4 border-b-2 border-[#1a1a1a] pb-3">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask()}
                placeholder={t("ed_ask_placeholder")}
                className="min-w-0 flex-1 bg-transparent text-lg md:text-xl placeholder:text-[#9ca3af] outline-none font-rr-sans"
              />
              <button
                onClick={ask}
                className="shrink-0 font-rr-mono text-[11px] uppercase tracking-[0.2em] text-[#6b7280] hover:text-[#1a1a1a]"
              >
                {t("ed_find_it")} →
              </button>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4 font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
              <button onClick={() => router.push("/now/add")} className="hover:text-[#1a1a1a]">
                {t("ed_paste")}
              </button>
              <button onClick={() => router.push("/now/add")} className="hover:text-[#1a1a1a]">
                {t("ed_upload")}
              </button>
              <button onClick={() => router.push("/now/add")} className="hover:text-[#1a1a1a]">
                {t("ed_describe")}
              </button>
            </div>
          </div>

          <div>
            <div className="border border-[#e5e7eb] bg-[#f8f9fa] p-6">
              <Kicker>{t("ed_desk")}</Kicker>
              <dl className="mt-5 space-y-4 text-[13px]">
                <div className="flex justify-between gap-4 border-b border-[#e5e7eb] pb-3">
                  <dt className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280] pt-0.5">
                    {t("ed_desk_market")}
                  </dt>
                  <dd className="text-right font-medium">{t("ed_desk_market_v")}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#e5e7eb] pb-3">
                  <dt className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280] pt-0.5">
                    {t("ed_desk_network")}
                  </dt>
                  <dd className="text-right font-medium">
                    {openCount > 0 ? `${openCount} ${t("ed_desk_network_open")}` : t("ed_desk_network_building")}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280] pt-0.5">
                    {t("ed_desk_rule")}
                  </dt>
                  <dd className="text-right font-medium">{t("ed_desk_rule_v")}</dd>
                </div>
              </dl>
              <div className="grid grid-cols-2 gap-2 mt-6">
                <Link
                  href="/requests/new"
                  className="bg-[#1a1a1a] text-white font-rr-mono text-[10px] uppercase tracking-[0.14em] text-center px-3 py-3.5 hover:bg-[#3a3a3a] transition-colors"
                >
                  + {t("ed_create_request")}
                </Link>
                <Link
                  href="/earn"
                  className="border border-[#1a1a1a] font-rr-mono text-[10px] uppercase tracking-[0.14em] text-center px-3 py-3.5 hover:bg-[#1a1a1a] hover:text-white transition-colors"
                >
                  {t("ed_im_here")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TICKER */}
      {tickerItems.length > 0 && (
        <div className="border-y border-[#e5e7eb] bg-[#f8f9fa] overflow-hidden py-2.5">
          <div className="rr-ticker-track font-rr-mono text-[11px] uppercase tracking-[0.14em] text-[#6b7280]">
            {[0, 1].map((copy) => (
              <span key={copy} className="inline-flex">
                {tickerItems.map((item, i) => (
                  <span key={i} className="mx-6 inline-flex items-center gap-6">
                    <span>{item}</span>
                    <span className="text-[#6b7280]">◆</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* DROPS & ANTICIPATION */}
      <DropsSection upcoming={drops.upcoming} expected={drops.expected} />

      {/* WHAT THE EXPERTS WRITE ABOUT */}
      <TrendsSection trends={trends} />

      {/* WHO BUYERS WATCH */}
      <BuyersSection />

      {/* WHAT IS MOVING NOW */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-12 md:py-16">
        <div className="flex items-end justify-between gap-4 mb-2">
          <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold">
            {t("ed_moving_title")}
          </h2>
          <div className="hidden md:block font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280] pb-2">
            {t("ed_moving_kicker")}
          </div>
        </div>
        <div className="border-t-2 border-[#1a1a1a]">
          {signals.length === 0 ? (
            <p className="py-10 text-sm text-[#6b7280]">{t("ed_moving_empty")}</p>
          ) : (
            signals.map((s, i) => {
              const name = dedupeName(s);
              return (
                <article key={s.id} className="grid grid-cols-[auto_1fr] md:grid-cols-[56px_120px_1fr_auto] gap-4 md:gap-6 py-6 border-b border-[#e5e7eb] items-start">
                  <div className="font-rr-mono text-[11px] text-[#9ca3af] pt-1">
                    {String(i + 1).padStart(3, "0")}
                  </div>
                  {s.imageUrl && (
                    <Link href={`/signals/${s.id}`} className="hidden md:block w-[120px] h-[120px] overflow-hidden bg-[#f8f9fa]">
                      <img src={s.imageUrl} alt={name} className="w-full h-full object-cover" loading="lazy" />
                    </Link>
                  )}
                  <div className="min-w-0">
                    <div className="font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
                      {categoryLabel((s.categories?.[0] ?? s.kindLabel ?? "").toString(), lang).replace(/_/g, " ")}
                    </div>
                    <h3 className="font-rr-editorial text-2xl md:text-[28px] font-semibold leading-tight mt-1.5">
                      <Link href={`/signals/${s.id}`} className="hover:underline">
                        {name || s.kindLabel}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 text-[13px] text-[#6b7280]">
                      {s.retail != null && <span className="font-medium text-[#1a1a1a]">${s.retail}</span>}
                      <span className="font-rr-mono text-[10px] uppercase tracking-[0.18em] border border-[#1a1a1a] text-[#6b7280] px-2 py-0.5">
                        {statusLabel(String(s.status), lang)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 mt-3">
                      <Link
                        href={`/signals/${s.id}`}
                        className="font-rr-mono text-[10px] uppercase tracking-[0.18em] border border-[#1a1a1a] px-4 py-2 hover:bg-[#1a1a1a] hover:text-white transition-colors"
                      >
                        {t("ed_open")} →
                      </Link>
                      <Link
                        href={runnerUrl(s)}
                        className="font-rr-mono text-[10px] uppercase tracking-[0.18em] text-[#6b7280] px-1 py-2 hover:underline"
                      >
                        {t("req_new_title")}
                      </Link>
                    </div>
                  </div>
                  <div className="hidden md:block" />
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* EARN */}
      <section className="border-t border-[#e5e7eb]">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 md:py-16 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <Kicker>{t("home_earn_kicker")}</Kicker>
            <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold mt-3">
              {t("home_earn_title")}
            </h2>
            <p className="text-sm text-[#6b7280] mt-4 max-w-md leading-relaxed">
              {openCount > 0
                ? `${t("home_earn_open_label")} ${openCount}`
                : t("home_earn_empty")}
            </p>
          </div>
          <div className="md:text-right">
            <Link
              href="/earn"
              className="inline-block bg-[#1a1a1a] text-white font-rr-mono text-[11px] uppercase tracking-[0.2em] px-8 py-4 hover:bg-[#3a3a3a] transition-colors"
            >
              {t("home_earn_cta")} →
            </Link>
          </div>
        </div>
      </section>

      {/* PROOF */}
      {proof.length > 0 && (
        <section className="border-t border-[#e5e7eb]">
          <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 md:py-16">
            <Kicker>{t("home_proof_kicker")}</Kicker>
            <h2 className="font-rr-editorial text-3xl md:text-[40px] font-semibold mt-3">
              {t("home_proof_title")}
            </h2>
            <p className="text-sm text-[#6b7280] mt-2">{t("home_proof_sub")}</p>
            <div className="mt-6 space-y-3">
              {proof.map((p) => (
                <Link
                  key={p.id}
                  href={`/requests/${p.id}`}
                  className="block border border-[#e5e7eb] bg-[#f8f9fa] p-5 hover:border-[#1a1a1a] transition-colors"
                >
                  <div className="font-medium">{p.title}</div>
                  <div className="font-rr-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280] mt-1.5">
                    {[p.brand, p.model].filter(Boolean).join(" · ")}
                    {[p.brand, p.model].filter(Boolean).length > 0 ? " · " : ""}
                    {new Date(p.updatedAt).toLocaleDateString(localeOf(lang))}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="border-t-2 border-[#1a1a1a]">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="font-rr-display font-extrabold text-lg tracking-tight">
            Alertyy
          </div>
          <div className="font-rr-editorial italic text-[#6b7280]">{t("ed_footer_tag")}</div>
          <nav className="flex gap-6 font-rr-mono text-[10px] uppercase tracking-[0.2em] text-[#6b7280]">
            <Link href="/now" className="hover:text-[#1a1a1a]">
              {t("ed_tab_discover")}
            </Link>
            <Link href="/earn" className="hover:text-[#1a1a1a]">
              {t("ed_tab_earn")}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
