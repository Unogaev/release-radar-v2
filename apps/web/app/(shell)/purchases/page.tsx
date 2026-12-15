import { makeTx } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { requireOwner } from "@/lib/session";
import { getMyPurchases } from "@/lib/data";
import { formatMoneyMinor } from "@/lib/format";
import { EmptyState } from "@/components/EmptyState";

export default async function PurchasesPage() {
  const userId = await requireOwner("/purchases");
  const lang = getServerLang();
  const tx = makeTx(lang);
  const purchases = await getMyPurchases(userId);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl text-rr-text">{tx("My purchases", "Mis compras", "Мои покупки")}</h1>
        <p className="text-sm text-rr-text-dim mt-1">
          {tx("Saved orders, purchase price and actual result.", "Pedidos guardados, precio de compra y resultado real.", "Сохранённые заказы, закупочная цена, фактический результат.")}
        </p>
      </header>

      {purchases.length === 0 ? (
        <EmptyState text={tx("No confirmed purchases yet.", "Aún no hay compras confirmadas.", "Пока нет подтверждённых покупок.")} />
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-rr-text-dim border-b border-rr-hair">
            <tr>
              <th className="py-2 font-normal">{tx("Item", "Artículo", "Товар")}</th>
              <th className="font-normal">{tx("Cost", "Costo", "Стоимость")}</th>
              <th className="font-normal">{tx("Status", "Estado", "Статус")}</th>
              <th className="font-normal">{tx("Result", "Resultado", "Результат")}</th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((p) => (
              <tr key={p.id} className="border-b border-rr-hair">
                <td className="py-3">
                  {p.productVariant.product.brand} {p.productVariant.product.normalizedModel}
                </td>
                <td>{formatMoneyMinor(p.actualCostMinor, p.currency, lang)}</td>
                <td className="text-rr-text-dim">{p.status}</td>
                <td>
                  {p.outcome === "sold" && p.actualProfitMinor != null
                    ? formatMoneyMinor(p.actualProfitMinor, p.currency, lang)
                    : p.outcome ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
