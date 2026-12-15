import { localeOf, makeTx, type Lang } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { statusLabel } from "@/lib/labels";
import { requireUserId } from "@/lib/session";
import { getCalendarEvents } from "@/lib/data";
import { formatDateEt } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";
import Link from "next/link";

const DECISION_RR: Record<string, { bg: string; text: string }> = {
  BUY_NOW: { bg: "bg-rr-buy", text: "text-white" },
  CONTACT_DEALER: { bg: "bg-rr-buy", text: "text-white" },
  SOURCE_NOW: { bg: "bg-rr-buy", text: "text-white" },
  APPLY_NOW: { bg: "bg-rr-apply", text: "text-white" },
  APPLY_RESERVE: { bg: "bg-rr-prepare", text: "text-white" },
  RESERVE_PICKUP: { bg: "bg-rr-prepare", text: "text-white" },
  PREPARE: { bg: "bg-rr-prepare", text: "text-white" },
  VERIFY: { bg: "bg-rr-watch-bg", text: "text-rr-watch" },
  VERIFY_IN_STORE: { bg: "bg-rr-watch-bg", text: "text-rr-watch" },
  WATCH: { bg: "bg-rr-watch-bg", text: "text-rr-watch" },
  WATCH_RESTOCK: { bg: "bg-rr-watch-bg", text: "text-rr-watch" },
  CLIENT_FIRST: { bg: "bg-rr-client-bg", text: "text-rr-client" },
  SKIP: { bg: "bg-rr-frame", text: "text-rr-muted" },
};

function dayKeyEt(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(date);
}

function dayLabelEt(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(localeOf(lang), {
    timeZone: "America/New_York",
    day: "numeric",
    month: "long",
    weekday: "short",
  }).format(date);
}

export default async function CalendarPage() {
  await requireUserId();
  const lang = getServerLang();
  const tx = makeTx(lang);
  const events = await getCalendarEvents("");

  const dated = events.filter((e) => e.timePrecision !== "tba" && e.startAtUtc);
  const undated = events.filter((e) => e.timePrecision === "tba");

  const groups = new Map<string, typeof dated>();
  for (const e of dated) {
    const key = dayKeyEt(e.startAtUtc as Date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }
  const sortedKeys = [...groups.keys()].sort();

  function DecisionBadge({ decisionId, status }: { decisionId: string; status: string }) {
    const meta = DECISION_RR[status] ?? { bg: "bg-rr-frame", text: "text-rr-muted" };
    return (
      <Link
        href={`/signals/${decisionId}`}
        className={`status-badge shrink-0 px-2.5 py-1 rounded self-start ${meta.bg} ${meta.text}`}
      >
        {statusLabel(status, lang)}
      </Link>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-rr-display text-2xl text-rr-text">{tx("Calendar", "Calendario", "Календарь")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">{tx("Confirmed release dates only.", "Solo fechas de lanzamiento confirmadas.", "Только подтверждённые даты релизов из базы.")}</p>
      </header>

      {sortedKeys.length === 0 && undated.length === 0 ? (
        <EmptyState text={tx("No confirmed release dates yet.", "Aún no hay fechas confirmadas.", "Нет подтверждённых дат релизов.")} />
      ) : (
        <div className="space-y-6">
          {sortedKeys.map((key) => {
            const dayEvents = groups.get(key)!;
            return (
              <div key={key} className="space-y-3">
                <div className="text-xs uppercase tracking-wide text-rr-muted">
                  {dayLabelEt(dayEvents[0].startAtUtc as Date, lang)}
                </div>
                <div className="space-y-3">
                  {dayEvents.map((e) => {
                    const decision = e.productVariant.decisions[0];
                    return (
                      <div key={e.id} className="border border-rr-hair rounded-2xl p-4 bg-rr-surface">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-rr-text font-medium">
                              {e.productVariant.product.brand} {e.productVariant.product.normalizedModel}
                            </div>
                            <div className="text-sm text-rr-text-dim mt-0.5">{e.productVariant.variantLabel}</div>
                            <div className="text-xs mt-2 text-rr-text-dim">{formatDateEt(e.startAtUtc, lang)}</div>
                          </div>
                          {decision && <DecisionBadge decisionId={decision.id} status={decision.status} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {undated.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-wide text-rr-muted">{tx("Date to be confirmed", "Fecha por confirmar", "Дата уточняется")}</div>
              <div className="space-y-3">
                {undated.map((e) => {
                  const decision = e.productVariant.decisions[0];
                  return (
                    <div key={e.id} className="border border-rr-hair rounded-2xl p-4 bg-rr-surface">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-rr-text font-medium">
                            {e.productVariant.product.brand} {e.productVariant.product.normalizedModel}
                          </div>
                          <div className="text-sm text-rr-text-dim mt-0.5">{e.productVariant.variantLabel}</div>
                          <div className="text-xs mt-2">
                            <span className="status-badge bg-rr-prepare-bg text-rr-prepare px-2 py-0.5 rounded">{tx("TIME TBA", "HORA POR ANUNCIAR", "ВРЕМЯ НЕ ОБЪЯВЛЕНО")}</span>
                          </div>
                        </div>
                        {decision && <DecisionBadge decisionId={decision.id} status={decision.status} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
