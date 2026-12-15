import { localeOf, makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function QuickSignalResultPage({ params }: { params: { id: string } }) {
  const lang = getServerLang();
  const tx = makeTx(lang);
  const signal = await prisma.signal.findUnique({ where: { id: params.id } });
  if (!signal) notFound();

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-rr-text">{tx("Signal saved", "Señal guardada", "Сигнал сохранён")}</h1>
        <p className="text-sm text-rr-muted mt-1">
          {tx("No automatic recognition yet: the data below is saved as entered.", "Aún sin reconocimiento automático: los datos se guardaron tal cual.", "Пока без автоматического распознавания — данные ниже сохранены как есть.")}
        </p>
      </header>

      <div className="border border-rr-frame rounded-lg p-4 space-y-3 text-sm">
        <div>
          <div className="text-xs text-rr-muted mb-1">URL</div>
          <div className="text-rr-text">{signal.url || "—"}</div>
        </div>
        <div>
          <div className="text-xs text-rr-muted mb-1">{tx("Text / comment", "Texto / comentario", "Текст / комментарий")}</div>
          <div className="text-rr-text whitespace-pre-wrap">{signal.rawText || "—"}</div>
        </div>
        <div>
          <div className="text-xs text-rr-muted mb-1">{tx("Saved", "Guardado", "Сохранено")}</div>
          <div className="text-rr-text">{new Date(signal.observedAt).toLocaleString(localeOf(lang), { timeZone: "America/New_York" })} ET{""}</div>
        </div>
      </div>

      <div className="flex gap-3">
        <Link
          href="/signals/new"
          className="flex-1 text-center bg-rr-accent hover:bg-rr-accent/90 text-rr-bg font-medium rounded px-4 py-3 text-sm tracking-wide transition-colors"
        >
          {tx("Fill in the full card →", "Completar la ficha →", "Заполнить полную карточку →")}
        </Link>
        <Link
          href="/signals/quick"
          className="flex-1 text-center border border-rr-frame hover:border-rr-frame text-rr-text rounded px-4 py-3 text-sm tracking-wide transition-colors"
        >
          {tx("Add another", "Agregar otra", "Добавить ещё один")}
        </Link>
      </div>
    </div>
  );
}
