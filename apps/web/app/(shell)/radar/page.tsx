import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { requireUserId } from "@/lib/session";
import { getRadarSignals } from "@/lib/data";
import { STATUS_COLOR, simpleLabel } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";
import { localizeEngineText } from "@/lib/engineText";
import Link from "next/link";

export default async function RadarPage() {
  await requireUserId();
  const lang = getServerLang();
  const tx = makeTx(lang);
  const decisions = await getRadarSignals();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl text-white">{tx("On the radar", "En el radar", "На радаре")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">
          {tx("Official announcements with no open sale yet, and early signals worth watching.", "Anuncios oficiales aún sin venta abierta y señales tempranas que conviene seguir.", "Официальные анонсы без открытых продаж, ранние сигналы, требующие наблюдения.")}
        </p>
      </header>

      {decisions.length === 0 ? (
        <EmptyState text={tx("The radar is empty.", "El radar está vacío.", "Радар пуст.")} />
      ) : (
        <div className="space-y-3">
          {decisions.map((d) => (
            <Link
              key={d.id}
              href={`/signals/${d.id}`}
              className="block border border-rr-hair rounded-lg p-4 hover:border-rr-accent/40 transition-colors bg-rr-surface/40"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-white font-medium">
                    {d.productVariant.product.brand} {d.productVariant.product.normalizedModel}
                  </div>
                  <div className="text-xs text-rr-text-dim mt-2">{localizeEngineText(d.rationale, lang)}</div>
                </div>
                <span
                  className={`status-badge shrink-0 px-2.5 py-1 rounded ${STATUS_COLOR[d.status]}`}
                >
                  {simpleLabel(d.status, lang)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
