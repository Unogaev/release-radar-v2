import { localizeEngineText } from "@/lib/engineText";
import { makeTx, pick, type Lang, type Localized } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { getOwnerId, requireUserId } from "@/lib/session";
import { getDecisionDetail } from "@/lib/data";
import { formatMoneyMinor, formatDateEt } from "@/lib/format";
import { notFound } from "next/navigation";
import { confirmPurchase } from "./actions";
import { getProductImage } from "@/lib/radar/fetchImage";
import { Badge } from "@/components/vitrina/Badge";
import { SourcesBlock, type EvidenceItem } from "@/components/vitrina/SourcesBlock";
import { ImageWithFallback } from "@/components/vitrina/ImageWithFallback";
import { AlertTriangle, ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c, i: number, str: string) => (i > 0 && /['\u2019]/.test(str[i - 1]) ? c : c.toUpperCase()));
}

function statusKey(status: string): "buy" | "apply" | "prepare" | "client" | "watch" | "skip" {
  const v = status.toLowerCase();
  if (v.includes("buy")) return "buy";
  if (v.includes("apply")) return "apply";
  if (v.includes("client")) return "client";
  if (v.includes("prepare") || v.includes("source")) return "prepare";
  if (v.includes("skip")) return "skip";
  return "watch";
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

const PLAYBOOK_PREP: Localized[] = [
  { en: "Account signed in and email + phone verified", es: "Sesión iniciada, con email y teléfono verificados", ru: "Вы вошли в аккаунт, email и телефон подтверждены" },
  { en: "Shipping address saved as default", es: "Dirección de envío guardada como predeterminada", ru: "Адрес доставки сохранён как основной" },
  { en: "Payment card saved as default — check its daily limit", es: "Tarjeta guardada como predeterminada; revisa su límite diario", ru: "Карта сохранена как основная — проверьте дневной лимит" },
  { en: "Be online 10 minutes before the drop", es: "Conéctate 10 minutos antes del drop", ru: "Будьте онлайн за 10 минут до дропа" },
  { en: "Know your exit: where you will resell and what the fees take", es: "Ten clara la salida: dónde revenderás y cuánto se llevan las comisiones", ru: "Знайте выход: где будете продавать и сколько съедят комиссии" },
];

const RETAILER_NOTES: { match: string[]; note: Localized }[] = [
  {
    match: ["snkrs", "nike"],
    note: {
      en: "Nike / SNKRS: limited launches run as a Draw in the SNKRS app — enter once per account, and the account must have a verified phone number. A win charges your saved card automatically, so the card and default address have to be right before you enter.",
      es: "Nike / SNKRS: los lanzamientos limitados se hacen por sorteo (Draw) en la app SNKRS. Participa una sola vez por cuenta, y la cuenta debe tener un teléfono verificado. Si ganas, se cobra automáticamente a tu tarjeta guardada, así que revisa la tarjeta y la dirección antes de participar.",
      ru: "Nike / SNKRS: лимитированные релизы идут через Draw в приложении SNKRS. Одна заявка на аккаунт, и у аккаунта должен быть подтверждён телефон. При выигрыше деньги списываются с сохранённой карты автоматически, поэтому карту и адрес проверьте до подачи заявки.",
    },
  },
  {
    match: ["adidas", "confirmed"],
    note: {
      en: "adidas Confirmed: launches run as draws in the Confirmed app — enter before the window closes, keep notifications on, and confirm the win in the app when it lands; the saved card is charged on a win.",
      es: "adidas Confirmed: los lanzamientos son sorteos en la app Confirmed. Participa antes del cierre, deja activas las notificaciones y confirma en la app si ganas; el cobro se hace a la tarjeta guardada.",
      ru: "adidas Confirmed: релизы идут розыгрышами в приложении Confirmed. Подайте заявку до закрытия, не выключайте уведомления и подтвердите выигрыш в приложении; деньги спишутся с сохранённой карты.",
    },
  },
  {
    match: ["kith"],
    note: {
      en: "Kith: limited launches usually run as draws on kith.com or in the Kith app — enter once with the exact size you want; for in-store draws, bring the ID that matches the entry.",
      es: "Kith: los lanzamientos limitados suelen ser sorteos en kith.com o en la app de Kith. Participa una vez con tu talla exacta; en los sorteos en tienda, lleva la identificación que coincide con tu inscripción.",
      ru: "Kith: лимитированные релизы обычно разыгрывают на kith.com или в приложении Kith. Подайте одну заявку с точным размером; для розыгрыша в магазине возьмите документ, который совпадает с заявкой.",
    },
  },
  {
    match: ["dover street market", "dsm"],
    note: {
      en: "Dover Street Market: launches sell online on the DSM store (DSMNY is the New York store) — be signed in before the time and move fast; there is no draw, sizes simply sell through.",
      es: "Dover Street Market: los lanzamientos se venden en la tienda online de DSM (DSMNY es la de Nueva York). Inicia sesión antes de la hora y actúa rápido; no hay sorteo, las tallas simplemente se agotan.",
      ru: "Dover Street Market: релизы продаются в онлайн-магазине DSM (DSMNY — нью-йоркский). Войдите заранее и действуйте быстро: розыгрыша нет, размеры просто раскупают.",
    },
  },
  {
    match: ["target"],
    note: {
      en: "Target: hot drops sell online — join the queue from the product page and stay on it; choose store pickup when it is offered, it skips shipping delays and holds the item at your store.",
      es: "Target: los drops populares se venden online. Entra en la fila desde la página del producto y no salgas de ella; elige retiro en tienda si lo ofrecen: evita demoras de envío y te reserva el artículo.",
      ru: "Target: горячие дропы продаются онлайн. Встаньте в очередь со страницы товара и не уходите с неё; если есть самовывоз, выбирайте его: не нужно ждать доставку, и товар держат за вами.",
    },
  },
  {
    match: ["walmart"],
    note: {
      en: "Walmart: hot drops sell online with a queue — join early, stay on the product page, and pick store pickup when offered; keep the saved card ready, popular items clear in minutes.",
      es: "Walmart: los drops populares se venden online con fila. Entra temprano, quédate en la página del producto y elige retiro en tienda si lo ofrecen; ten lista la tarjeta guardada, lo popular se agota en minutos.",
      ru: "Walmart: горячие дропы продаются онлайн через очередь. Заходите заранее, оставайтесь на странице товара и выбирайте самовывоз, если он есть; держите карту наготове, популярное уходит за минуты.",
    },
  },
  {
    match: ["bobs watches", "bobswatches", "watches"],
    note: {
      en: "Watch sellers (BobsWatches and similar): this is a pre-owned watch — before you pay, verify the authenticity paperwork, box and service history and check the return window. The papers are part of the resale value.",
      es: "Vendedores de relojes (BobsWatches y similares): es un reloj de segunda mano. Antes de pagar, verifica los papeles de autenticidad, la caja y el historial de servicio, y revisa el plazo de devolución. Los papeles son parte del valor de reventa.",
      ru: "Продавцы часов (BobsWatches и похожие): это часы с вторичного рынка. До оплаты проверьте документы, коробку, историю обслуживания и срок возврата. Документы — часть цены при перепродаже.",
    },
  },
];

function retailerNoteFor(store: string | null, lang: Lang): string {
  if (store) {
    const key = store.toLowerCase();
    const hit = RETAILER_NOTES.find((r) => r.match.some((m) => key.includes(m)));
    if (hit) return pick(lang, hit.note);
  }
  return pick(lang, {
    en: "Prepare on the retailer's own site: one account in your own name, verified email and phone, a saved default address and card — and read the launch rules on the product page before the window opens.",
    es: "Prepárate en el sitio de la tienda: una sola cuenta a tu nombre, email y teléfono verificados, dirección y tarjeta guardadas. Lee las reglas del lanzamiento en la página del producto antes de que abra.",
    ru: "Подготовьтесь на сайте магазина: один аккаунт на ваше имя, подтверждённые email и телефон, сохранённые адрес и карта. Правила запуска прочитайте на странице товара до открытия.",
  });
}

export default async function SignalDetailPage({ params }: { params: { id: string } }) {
  await requireUserId();
  const owner = await getOwnerId();
  const lang = getServerLang();
  const tx = makeTx(lang);
  const decision = await getDecisionDetail(params.id);
  if (!decision) notFound();

  const pv = decision.productVariant;
  const releaseEvent = pv.releaseEvents[0];
  const modelLabel = titleCase(pv.product.normalizedModel);
  const resolvedImage = await getProductImage(pv.product.brand, modelLabel);
  const searchImageUrl =
    typeof resolvedImage === "string"
      ? resolvedImage
      : ((resolvedImage as unknown as { url?: string } | null)?.url ?? null);
  const imageUrl = pv.feedCard?.imageUrl ?? searchImageUrl;
  const brand = pv.product.brand;

  const evidenceItems: EvidenceItem[] = pv.evidence.map((e) => ({
    type: "evidence",
    site: e.source.name,
    url:
      (e.source as unknown as { url?: string | null }).url ??
      (e as unknown as { url?: string | null }).url ??
      null,
    confirms: `${tx("Observed", "Observado", "Замечено")} ${formatDateEt(e.observedAt, lang)}`,
    level: String(e.level),
    at: null,
  }));

  const runnerParams = new URLSearchParams();
  runnerParams.set("brand", brand);
  runnerParams.set("model", modelLabel);

  const playbookStore =
    pv.availabilityChecks.find((c) => c.sellerOfRecord)?.sellerOfRecord ?? null;
  const statusUpper = decision.status.toUpperCase();
  const releaseStart = releaseEvent?.startAtUtc ?? null;
  const isFutureRelease = releaseStart ? releaseStart.getTime() > Date.now() : false;
  const releaseLine = statusUpper.includes("BUY")
    ? tx("First come, first served — this can sell out in under a minute.", "Por orden de llegada: puede agotarse en menos de un minuto.", "Кто первый, тот и купил — может закончиться меньше чем за минуту.")
    : statusUpper.includes("APPLY")
      ? tx("Raffle / draw — enter once, correctly, before the window closes.", "Sorteo: participa una sola vez, con los datos correctos, antes de que cierre.", "Розыгрыш — одна правильная заявка до закрытия окна.")
      : statusKey(decision.status) === "prepare" && isFutureRelease
        ? tx("Scheduled drop — preparation beats speed.", "Drop programado: la preparación vale más que la velocidad.", "Дроп по расписанию — подготовка важнее скорости.")
        : tx("No fixed window is set for this one yet — the preparation below is the play either way.", "Aún no hay fecha fija; de todos modos, conviene hacer la preparación de abajo.", "Точного окна пока нет — подготовка ниже пригодится в любом случае.");
  const retailerNote = retailerNoteFor(playbookStore, lang);
  const latestSale = pv.marketSales[0] ?? null;
  const exitLine = latestSale
    ? tx(
        `Exit plan: completed sales are the reference — the most recent one on this page is ${formatMoneyMinor(latestSale.priceMinor, latestSale.currency, lang)} on ${latestSale.platform}. Sell where those sales happen, and subtract that marketplace's fees and shipping before you count profit.`,
        `Plan de salida: la referencia son las ventas completadas. La más reciente aquí es de ${formatMoneyMinor(latestSale.priceMinor, latestSale.currency, lang)} en ${latestSale.platform}. Vende donde ocurren esas ventas y resta las comisiones y el envío antes de contar la ganancia.`,
        `План выхода: ориентир — завершённые продажи. Последняя на этой странице: ${formatMoneyMinor(latestSale.priceMinor, latestSale.currency, lang)} на ${latestSale.platform}. Продавайте там, где идут эти сделки, и вычтите комиссии площадки и доставку, прежде чем считать прибыль.`,
      )
    : tx(
        "Exit plan: check completed sales before you buy — never buy without a sold-price reference.",
        "Plan de salida: revisa las ventas completadas antes de comprar. Nunca compres sin un precio de venta real como referencia.",
        "План выхода: до покупки проверьте завершённые продажи. Никогда не покупайте, не зная реальной цены сделок.",
      );
  const pricedCheck = pv.availabilityChecks.find((c) => c.priceUsd != null) ?? null;
  const retailUsd = pricedCheck?.priceUsd ?? null;
  const listedCurrency = pricedCheck?.currency?.trim()
    ? pricedCheck.currency.trim().toUpperCase()
    : null;
  const showListedCurrency = listedCurrency !== null && listedCurrency !== "USD";

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
      <Link href="/now" className="inline-flex items-center gap-1 text-[13px] text-[#6b7280] hover:text-[#1a1a1a]">
        <ArrowLeft size={14} /> {tx("Back to feed", "Volver al feed", "Назад в ленту")}
      </Link>

      <div className="overflow-hidden rounded-[16px] border border-[#e5e7eb] bg-white">
        <ImageWithFallback src={imageUrl} alt={`${brand} ${modelLabel}`} className="aspect-[16/10] w-full" eager />
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[12px] text-[#6b7280]">{brand}</div>
              <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-[#1a1a1a]">{modelLabel}</h1>
              <div className="mt-0.5 text-[13px] text-[#6b7280]">{pv.variantLabel}</div>
            </div>
            <Badge status={statusKey(decision.status)} />
          </div>
          {decision.rationale && (
            <p className="mt-3 text-[14px] leading-relaxed text-[#374151]">{localizeEngineText(decision.rationale, lang)}</p>
          )}
          <div className="mt-2 text-[12px] tabular-nums text-[#9ca3af]">
            {tx("Evidence confidence", "Confianza en la evidencia", "Надёжность данных")} {decision.evidenceConfidence}/100
          </div>
        </div>
      </div>

      {retailUsd != null && (
        <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
          <h2 className="mb-2 text-[14px] font-semibold text-[#1a1a1a]">{tx("Price", "Precio", "Цена")}</h2>
          <div className="flex justify-between py-1 text-[14px]">
            <span className="text-[#6b7280]">{tx("Retail price", "Precio de tienda", "Цена в магазине")}</span>
            <span className="tabular-nums font-medium text-[#1a1a1a]">{formatUsd(retailUsd)}</span>
          </div>
          {showListedCurrency && (
            <div className="flex justify-between py-1 text-[14px]">
              <span className="text-[#6b7280]">{tx("Listed currency", "Moneda publicada", "Валюта магазина")}</span>
              <span className="font-medium text-[#1a1a1a]">{listedCurrency}</span>
            </div>
          )}
          {pricedCheck?.sellerOfRecord && (
            <div className="flex justify-between py-1 text-[14px]">
              <span className="text-[#6b7280]">{tx("Seller", "Vendedor", "Продавец")}</span>
              <span className="text-[#1a1a1a]">{pricedCheck.sellerOfRecord}</span>
            </div>
          )}
        </section>
      )}

      <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
        <h2 className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-[#1a1a1a]">
          <CalendarDays size={16} /> {tx("When", "Cuándo", "Когда")}
        </h2>
        {releaseEvent?.startAtUtc ? (
          releaseEvent.timePrecision === "tba" ? (
            <span className="text-[14px] text-[#6b7280]">{tx("Time to be announced", "Hora por anunciar", "Время пока не объявлено")}</span>
          ) : (
            <div className="text-[15px] font-medium tabular-nums text-[#1a1a1a]">{formatDateEt(releaseEvent.startAtUtc, lang)}</div>
          )
        ) : (
          <p className="text-[14px] leading-relaxed text-[#6b7280]">{tx("No fixed window is set for this one yet — this is a live opportunity; watch for changes.", "Aún no hay fecha fija: es una oportunidad abierta, sigue los cambios.", "Точного окна пока нет — возможность открыта, следите за изменениями.")}</p>
        )}
      </section>

      {(pv.marketSales.length > 0 || pv.marketAsks.length > 0) && (
        <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
          <h2 className="mb-2 text-[14px] font-semibold text-[#1a1a1a]">{tx("Market", "Mercado", "Рынок")}</h2>
          {pv.marketSales.length > 0 && (
            <div className="mb-3">
              <div className="mb-1 text-[12px] text-[#6b7280]">{tx("Completed sales", "Ventas completadas", "Завершённые продажи")}</div>
              {pv.marketSales.map((s) => (
                <div key={s.id} className="flex justify-between py-1 text-[14px]">
                  <span className="text-[#6b7280]">{s.platform}</span>
                  <span className="tabular-nums font-medium text-[#1a1a1a]">{formatMoneyMinor(s.priceMinor, s.currency, lang)}</span>
                </div>
              ))}
            </div>
          )}
          {pv.marketAsks.length > 0 && (
            <div>
              <div className="mb-1 text-[12px] text-[#6b7280]">{tx("Asks — not sales", "Precios pedidos, no son ventas", "Цены объявлений — это не продажи")}</div>
              {pv.marketAsks.map((a) => (
                <div key={a.id} className="flex justify-between py-1 text-[14px]">
                  <span className="text-[#6b7280]">{a.platform}</span>
                  <span className="tabular-nums text-[#9ca3af]">{formatMoneyMinor(a.priceMinor, a.currency, lang)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#16a34a]">
          {tx("Speculator's Playbook", "Guía del revendedor", "Плейбук реселлера")}
        </div>
        <h2 className="mb-2 mt-1 text-[14px] font-semibold text-[#1a1a1a]">
          {tx("How an experienced reseller plays this drop", "Cómo aborda este drop un revendedor con experiencia", "Как этот дроп берёт опытный реселлер")}
        </h2>
        <p className="text-[14px] font-medium leading-relaxed text-[#1a1a1a]">{releaseLine}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-[#374151]">{retailerNote}</p>
        {playbookStore && (
          <p className="mt-2 text-[12px] text-[#6b7280]">{tx("Retailer", "Tienda", "Магазин")}: {playbookStore}</p>
        )}
        <div className="mt-3 text-[12px] font-semibold text-[#1a1a1a]">{tx("Prep checklist", "Lista de preparación", "Чек-лист подготовки")}</div>
        <ul className="mt-1.5 space-y-1.5">
          {PLAYBOOK_PREP.map((item) => (
            <li key={item.en} className="flex items-start gap-2 text-[13px] text-[#374151]">
              <span aria-hidden="true" className="mt-[1px] text-[#9ca3af]">☐</span>
              <span>{pick(lang, item)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-relaxed text-[#374151]">{exitLine}</p>
        <Link href="/playbook" className="mt-3 inline-flex text-[13px] font-semibold text-[#16a34a] hover:underline">
          {tx("Full playbook →", "Guía completa →", "Весь плейбук →")}
        </Link>
      </section>

      {decision.blockedReasons.length > 0 && (
        <section className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
          <h2 className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-[#1a1a1a]">
            <AlertTriangle size={16} className="text-[#d97706]" /> {tx("Why not a stronger status", "Por qué no tiene un estado más fuerte", "Почему статус не выше")}
          </h2>
          <ul className="space-y-1">
            {decision.blockedReasons.map((r, i) => (
              <li key={i} className="text-[13px] text-[#6b7280]">{localizeEngineText(r, lang)}</li>
            ))}
          </ul>
        </section>
      )}

      <SourcesBlock items={evidenceItems} />

      <Link
        href={`/requests/new?${runnerParams.toString()}`}
        className="flex w-full items-center justify-center rounded-[12px] border border-[#e5e7eb] bg-white px-4 py-3 text-[14px] font-semibold text-[#1a1a1a]"
      >
        {tx("Find a runner", "Encontrar un runner", "Найти runner'а")}
      </Link>

      {owner && decision.status === "BUY_NOW" && (
        <form action={confirmPurchase.bind(null, pv.id, decision.id)} className="rounded-[16px] border border-[#e5e7eb] bg-white p-4">
          <label className="mb-1 block text-[12px] text-[#6b7280]">{tx("Actual cost ($)", "Costo real ($)", "Фактическая стоимость ($)")}</label>
          <input name="actualCost" type="number" step="0.01" required className="mb-3 w-full rounded-[12px] border border-[#e5e7eb] px-3 py-2 text-[14px]" />
          <button type="submit" className="w-full rounded-[12px] bg-[#16a34a] px-4 py-3 text-[14px] font-semibold text-white">
            {tx("Confirm purchase", "Confirmar compra", "Подтвердить покупку")}
          </button>
        </form>
      )}
    </div>
  );
}
