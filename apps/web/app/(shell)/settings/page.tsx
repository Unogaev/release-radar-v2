import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/session";
import { saveSettings } from "./actions";

function field(cls: string) {
  return `w-full rounded-lg border border-rr-frame bg-rr-bg px-3 py-2 text-sm text-rr-text ${cls}`;
}
function label() {
  return "block text-xs font-medium text-rr-text-dim mb-1";
}
function hint() {
  return "text-xs text-rr-text-dim mt-1";
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: { saved?: string };
}) {
  const userId = await requireOwner("/settings");
  const tx = makeTx(getServerLang());
  const prefs = await prisma.userPreferences.findUnique({ where: { userId } });

  const dollars = (minor: number | null | undefined) =>
    minor != null ? (minor / 100).toString() : "";

  return (
    <div className="space-y-6 max-w-2xl">
      <header>
        <h1 className="font-display text-2xl text-rr-text">{tx("Settings", "Ajustes", "Настройки")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">
          {tx("Limits the decision engine actually uses. An empty field means the limit is off, and the engine says so in its reasoning.", "Límites que usa el motor de decisiones. Un campo vacío significa que el límite no se aplica, y el motor lo indica en su explicación.", "Пороги, которые реально читает движок решений. Пустое поле = порог не применяется (и движок честно пишет об этом в обосновании).")}
        </p>
      </header>

      {searchParams.saved === "1" && (
        <div className="border border-rr-frame bg-rr-surface-hi px-4 py-3 text-sm text-rr-text">
          {tx("Saved. New decisions will use these limits.", "Guardado. Las nuevas decisiones usarán estos límites.", "Сохранено. Новые решения будут учитывать эти пороги.")}
        </div>
      )}

      <form action={saveSettings} className="space-y-5">
        <section className="rounded-xl border border-rr-frame bg-rr-surface p-5 space-y-4">
          <h2 className="text-sm font-semibold text-rr-text">{tx("Budget and goal", "Presupuesto y objetivo", "Бюджет и цель")}</h2>

          <div>
            <label className={label()} htmlFor="budget">
              {tx("Maximum budget per purchase, $", "Presupuesto máximo por compra, $", "Максимальный бюджет на покупку, $")}
            </label>
            <input
              id="budget"
              name="budget"
              type="number"
              min="0"
              step="0.01"
              placeholder={tx("e.g. 500", "p. ej. 500", "например 500")}
              defaultValue={dollars(prefs?.budgetMinor)}
              className={field("")}
            />
            <p className={hint()}>
              {tx("BUY NOW is blocked when the full cost (price + tax + shipping) is over budget.", "BUY NOW se bloquea si el costo total (precio + impuesto + envío) supera el presupuesto.", "BUY NOW блокируется, если полная стоимость (цена + налог + доставка) выше бюджета.")}
            </p>
          </div>

          <div>
            <label className={label()} htmlFor="goal">
              {tx("Goal", "Objetivo", "Цель")}
            </label>
            <select
              id="goal"
              name="goal"
              defaultValue={prefs?.goal ?? "self"}
              className={field("")}
            >
              <option value="self">{tx("For myself", "Para mí", "Покупка себе")}</option>
              <option value="resale">{tx("Resale", "Reventa", "Перепродажа")}</option>
            </select>
            <p className={hint()}>
              {tx("For resale, the engine needs real completed sales or a confirmed client request. Listings alone are not enough.", "Para reventa, el motor exige ventas completadas reales o un pedido confirmado de un cliente. Los anuncios por sí solos no bastan.", "Для перепродажи движок требует реальные завершённые продажи или подтверждённый запрос клиента — одних объявлений недостаточно.")}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-rr-frame bg-rr-surface p-5 space-y-4">
          <h2 className="text-sm font-semibold text-rr-text">
            {tx("Resale limits", "Límites de reventa", "Пороги перепродажи")}
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label()} htmlFor="minProfit">
                {tx("Min. profit, $", "Ganancia mín., $", "Мин. прибыль, $")}
              </label>
              <input
                id="minProfit"
                name="minProfit"
                type="number"
                min="0"
                step="0.01"
                placeholder={tx("e.g. 50", "p. ej. 50", "например 50")}
                defaultValue={dollars(prefs?.minProfitMinor)}
                className={field("")}
              />
            </div>
            <div>
              <label className={label()} htmlFor="minRoi">
                {tx("Min. ROI, %", "ROI mín., %", "Мин. ROI, %")}
              </label>
              <input
                id="minRoi"
                name="minRoi"
                type="number"
                min="0"
                step="0.1"
                placeholder={tx("e.g. 20", "p. ej. 20", "например 20")}
                defaultValue={
                  prefs?.minRoi != null ? (prefs.minRoi * 100).toString() : ""
                }
                className={field("")}
              />
            </div>
          </div>
          <p className={hint()}>
            {tx("If empty, the category defaults apply (for example, ROI ≥ 20% for regular resale).", "Si están vacíos, se aplican los valores de la categoría (por ejemplo, ROI ≥ 20% para reventa normal).", "Если не заданы — действуют стандартные пороги категории (например, ROI ≥ 20% для обычной перепродажи).")}
          </p>
        </section>

        <section className="rounded-xl border border-rr-frame bg-rr-surface p-5 space-y-4">
          <h2 className="text-sm font-semibold text-rr-text">
            {tx("Sellers and interests", "Vendedores e intereses", "Продавцы и интересы")}
          </h2>

          <div>
            <label className={label()} htmlFor="allowedRetailers">
              {tx("Trusted sellers (comma-separated)", "Vendedores de confianza (separados por comas)", "Доверенные продавцы (через запятую)")}
            </label>
            <input
              id="allowedRetailers"
              name="allowedRetailers"
              type="text"
              placeholder="nike.com, footlocker.com"
              defaultValue={(prefs?.allowedRetailers ?? []).join(", ")}
              className={field("")}
            />
            <p className={hint()}>
              {tx("BUY NOW is possible only with a seller on this list. Empty means any seller we watch.", "BUY NOW solo es posible con un vendedor de esta lista. Vacío significa cualquier vendedor que seguimos.", "BUY NOW возможен только у продавца из этого списка. Пусто = любой наблюдаемый продавец.")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label()} htmlFor="zip">
                {tx("ZIP code", "Código postal", "ZIP-код")}
              </label>
              <input
                id="zip"
                name="zip"
                type="text"
                inputMode="numeric"
                placeholder="33160"
                defaultValue={prefs?.zip ?? ""}
                className={field("")}
              />
            </div>
          </div>

          <div>
            <label className={label()} htmlFor="categories">
              {tx("Categories (comma-separated)", "Categorías (separadas por comas)", "Категории (через запятую)")}
            </label>
            <input
              id="categories"
              name="categories"
              type="text"
              placeholder="sneakers, gpu"
              defaultValue={(prefs?.categories ?? []).join(", ")}
              className={field("")}
            />
          </div>

          <div>
            <label className={label()} htmlFor="brands">
              {tx("Brands (comma-separated)", "Marcas (separadas por comas)", "Бренды (через запятую)")}
            </label>
            <input
              id="brands"
              name="brands"
              type="text"
              placeholder="Nike, LEGO"
              defaultValue={(prefs?.brands ?? []).join(", ")}
              className={field("")}
            />
          </div>
        </section>

        <button
          type="submit"
          className="rounded-lg bg-rr-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          {tx("Save", "Guardar", "Сохранить")}
        </button>
      </form>
    </div>
  );
}
