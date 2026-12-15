"use client";

import Link from "next/link";
import { LangSwitcher } from "@/components/LangSwitcher";
import { useLanguage } from "@/lib/i18n";
import { alertTitle } from "@/lib/labels";
import { pick, type Localized } from "@/lib/lang";
import { timeAgo } from "@/lib/timeAgo";
import type { NewsItem } from "@/lib/radar/types";
import { decodeHtmlEntities } from "@/lib/radar/text";

const TAG_STYLE: Record<NewsItem["kind"], { label: Localized; className: string }> = {
  NEWS: { label: { en: "NEWS", es: "NOTICIA", ru: "НОВОСТЬ" }, className: "bg-rr-hair text-rr-muted" },
  MARKET: { label: { en: "SALE STORY", es: "HISTORIA DE VENTA", ru: "ИСТОРИЯ СДЕЛКИ" }, className: "bg-rr-apply-bg text-rr-apply" },
  RELEASE: { label: { en: "RELEASE", es: "LANZAMIENTO", ru: "РЕЛИЗ" }, className: "bg-rr-client-bg text-rr-client" },
  SIGNAL: { label: { en: "SIGNAL", es: "SEÑAL", ru: "СИГНАЛ" }, className: "bg-rr-buy-bg text-rr-buy" },
  ALERT: { label: { en: "ALERT", es: "ALERTA", ru: "АЛЕРТ" }, className: "bg-rr-risk-bg text-rr-risk" },
};

function hueFor(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % 360;
}

function brandCover(label: string): string {
  const h = hueFor(label);
  const initials = label
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="hsl(${h},34%,88%)"/>
        <stop offset="1" stop-color="hsl(${(h + 40) % 360},40%,80%)"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="16" fill="url(#g)"/>
    <circle cx="60" cy="46" r="26" fill="rgba(22,21,20,0.08)"/>
    <text x="60" y="56" font-family="sans-serif" font-size="26" font-weight="700" fill="rgba(22,21,20,0.72)" text-anchor="middle">${initials}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export function NewsFeedClient({ items }: { items: NewsItem[] }) {
  const { lang, tx } = useLanguage();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-4 flex items-center justify-between gap-4">
          <Link href="/now" className="inline-flex text-xs font-semibold text-rr-accent">← {tx("Back to feed", "Volver al feed", "Вернуться в ленту")}</Link>
          <LangSwitcher />
        </div>
        <h1 className="font-rr-display text-[22px] tracking-[-0.01em]">{tx("News & releases", "Noticias y lanzamientos", "Новости и релизы")}</h1>
        <p className="mt-1 text-[13px] text-rr-text-dim">
          {tx("Releases alongside stories of record sales and big margins. Asking prices are never shown as completed sales.", "Lanzamientos junto con historias de ventas récord y grandes márgenes. Los precios pedidos nunca se muestran como ventas completadas.", "Релизы чередуются с историями рекордных продаж и большой маржи. Asking prices не выдаются за состоявшиеся сделки.")}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-rr-hair bg-rr-surface px-6 py-10 text-center">
          <div className="font-rr-display text-[15px]">{tx("Nothing here yet", "Aún no hay nada", "Пока ничего нет")}</div>
          <div className="mt-1 text-[12.5px] text-rr-text-dim">
            {tx("News, releases and alerts will appear here as soon as they are collected.", "Las noticias, los lanzamientos y las alertas aparecerán aquí en cuanto se recopilen.", "Новости, релизы и алерты появятся здесь, как только будут собраны.")}
          </div>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-rr-hair rounded-2xl border border-rr-hair bg-rr-surface">
          {items.map((item) => {
            const tag = TAG_STYLE[item.kind];
            const cover = item.imageUrl ?? brandCover(item.brand ?? item.source);
            const body = (
              <div className="flex items-center gap-3 px-4 py-3">
                <img src={cover} alt="" referrerPolicy="no-referrer" className="h-16 w-16 flex-none rounded-xl object-cover sm:h-20 sm:w-20" />
                <div className="min-w-0 flex-1">
                  <span className={`inline-block rounded px-1.5 py-0.5 font-rr-mono text-[8.5px] font-bold uppercase tracking-[0.06em] ${tag.className}`}>
                    {pick(lang, tag.label)}{item.category ? ` · ${item.category}` : ""}
                  </span>
                  <div className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug">{alertTitle(decodeHtmlEntities(item.headline), lang)}</div>
                  <div className="mt-0.5 font-rr-mono text-[10px] text-rr-faint">
                    {item.source} · {timeAgo(item.observedAt, tx)}
                  </div>
                </div>
              </div>
            );
            return item.sourceUrl ? (
              <Link key={item.id} href={item.sourceUrl} target="_blank" rel="noreferrer" className="transition-colors hover:bg-rr-surface-hi">
                {body}
              </Link>
            ) : (
              <div key={item.id}>{body}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
