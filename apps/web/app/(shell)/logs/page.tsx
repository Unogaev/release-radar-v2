import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";

export default function LogsPage() {
  const tx = makeTx(getServerLang());
  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-2xl text-rr-text">{tx("Collection Logs", "Registros", "Логи сбора")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">{tx("This section is in development and will arrive in a later update.", "Esta sección está en desarrollo y llegará en una próxima actualización.", "Раздел в разработке — появится в одном из следующих обновлений.")}</p>
      </header>
      <div className="border border-rr-frame rounded-xl p-10 text-center text-sm text-rr-text-dim bg-rr-surface">
        {tx("The full section is coming soon.", "Pronto estará disponible la sección completa.", "Скоро здесь появится полноценный раздел.")}
      </div>
    </div>
  );
}
