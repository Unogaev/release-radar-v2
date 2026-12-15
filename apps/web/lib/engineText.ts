// Decision-engine sentences are stored in Russian. This maps them for display;
// status and evidence codes stay as they are. Unknown text renders unchanged.
import type { Lang } from "./lang";

// Whole sentences, matched as they are.
const SENTENCES: [ru: string, en: string, es: string][] = [
  ["(проблемный retailer требует E4)", "(problem retailer, needs E4)", "(tienda problemática, requiere E4)"],
  ["Application/raffle открыт, все условия раскрыты пользователю.", "The raffle is open and all its terms are known.", "El sorteo está abierto y se conocen todas sus condiciones."],
  ["Application/raffle/waitlist не открыт.", "The raffle or waitlist is not open.", "El sorteo o la lista de espera no está abierto."],
  ["Auto-charge условия не раскрыты пользователю.", "Auto-charge terms are not disclosed.", "No se informan las condiciones de cobro automático."],
  ["Buyer request или инвентарный риск подтверждён, параметры сохранены.", "A buyer request or inventory risk is confirmed and the details are saved.", "Hay un pedido de comprador o un riesgo de inventario confirmado, con los datos guardados."],
  ["Closing time неизвестно.", "Closing time unknown.", "Hora de cierre desconocida."],
  ["Customer ceiling не сохранён.", "Client's price ceiling not saved.", "Tope de precio del cliente no guardado."],
  ["Eligibility неизвестна.", "Eligibility unknown.", "Requisitos de participación desconocidos."],
  ["Max buy price или quantity limit не заданы.", "Max buy price or quantity limit not set.", "Precio máximo o límite de cantidad sin definir."],
  ["Projected economics не проходит порог.", "Projected profit does not reach the limit.", "La ganancia proyectada no alcanza el mínimo."],
  ["Source cost выше вычисленного max_source_price.", "Source cost is above the maximum source price.", "El costo de origen supera el máximo calculado."],
  ["URL/механизм запуска неизвестен.", "Launch page or method unknown.", "Página o método de lanzamiento desconocido."],
  ["[BUY_NOW] Дорогая позиция без подтверждённого дефицита/клиента — override на CLIENT_FIRST/APPLY_NOW/CONTACT_DEALER (spec §3.6).", "[BUY_NOW] Expensive item without confirmed scarcity or a client: moved to CLIENT_FIRST/APPLY_NOW/CONTACT_DEALER.", "[BUY_NOW] Artículo caro sin escasez confirmada ni cliente: pasa a CLIENT_FIRST/APPLY_NOW/CONTACT_DEALER."],
  ["Все hard gates BUY_NOW пройдены.", "All BUY_NOW checks passed.", "Se cumplen todas las condiciones de BUY_NOW."],
  ["Дата/время не официальны.", "Date and time are not official.", "La fecha y la hora no son oficiales."],
  ["Для перепродажи нет completed sales или подтверждённого клиента.", "No completed sales or confirmed client for resale.", "Sin ventas completadas ni cliente confirmado para la reventa."],
  ["Дорогая позиция без подтверждённого клиента — сначала подтверждаем клиента, не рискуем инвентарём (spec §3.6).", "Expensive item without a confirmed client: confirm the client first, do not risk inventory.", "Artículo caro sin cliente confirmado: primero confirma al cliente, no arriesgues inventario."],
  ["Единичный отчёт без подтверждённого store-level checkout.", "A single report without a confirmed in-store checkout.", "Un solo reporte, sin compra en tienda confirmada."],
  ["Есть блокирующий legal/logistics risk.", "There is a blocking legal or logistics risk.", "Hay un riesgo legal o logístico que lo bloquea."],
  ["Не объяснено, что произойдёт при выигрыше.", "What happens on a win is not explained.", "No se explica qué ocurre si ganas."],
  ["Недостаточно доказательств продавца, цены, подлинности или наличия.", "Not enough evidence of the seller, price, authenticity or availability.", "Faltan pruebas del vendedor, el precio, la autenticidad o la disponibilidad."],
  ["Нет ни buyer request, ни неприемлемого инвентарного риска по цене.", "There is no buyer request and no unacceptable inventory risk at this price.", "No hay pedido de comprador ni un riesgo de inventario inaceptable a este precio."],
  ["Подготовительные действия не сформированы.", "Preparation steps are not set.", "Los pasos de preparación no están definidos."],
  ["Правила заявки неизвестны.", "Entry rules unknown.", "Reglas de participación desconocidas."],
  ["Продукт/вариант не идентифицирован точно.", "The exact product or variant is not identified.", "No se identificó el producto o la variante exacta."],
  ["Размер/цвет/конфигурация не сохранены.", "Size, color or configuration not saved.", "Talla, color o configuración no guardados."],
  ["Событие не подтверждено источником E2.", "The event is not confirmed by an E2 source.", "El evento no está confirmado por una fuente E2."],
  ["Событие подтверждено официально, время известно.", "The event is officially confirmed and the time is known.", "El evento está confirmado oficialmente y se conoce la hora."],
  ["Товар был actionable, сейчас недоступен — ждём restock.", "It was available before and is not now: waiting for a restock.", "Estuvo disponible y ahora no: esperamos el restock."],
];

const RULES: { ru: RegExp; en: string; es: string }[] = [
  { ru: /Evidence level (E\d+_[A-Z0-9_]+) ниже требуемого (E\d+_[A-Z0-9_]+)/g, en: "Evidence level $1 is below the required $2", es: "El nivel de evidencia $1 está por debajo del requerido $2" },
  { ru: /Deadline не сохранён\./g, en: "Deadline not saved.", es: "Fecha límite no guardada." },
  { ru: /Время TBA\s*[—–-]\s*допустим только WATCH, пока время не подтверждено\./g, en: "Time TBA — only WATCH applies until the time is confirmed.", es: "Hora por anunciar: solo aplica WATCH hasta que se confirme." },
  { ru: /Checkout price или полная стоимость неизвестны\./g, en: "Checkout price or full cost unknown.", es: "Precio final o costo total desconocido." },
  { ru: /^checkout_unverified$/, en: "Checkout unverified", es: "Compra sin verificar" },
  { ru: /^completed_sales_unverified$/, en: "Completed sales unverified", es: "Ventas completadas sin verificar" },
  { ru: /Интересно, но действие ещё не подтверждено\./g, en: "Interesting, but the action is not yet confirmed.", es: "Interesante, pero la acción aún no está confirmada." },
  { ru: /Score ([\d.]+) ниже порога, buyer request отсутствует\./g, en: "Score $1 is below the limit and there is no buyer request.", es: "La puntuación $1 está por debajo del mínimo y no hay pedido de comprador." },
  { ru: /Полная стоимость (.+?) превышает бюджет (.+?)\.(?=\s|$)/g, en: "Full cost $1 is over the budget of $2.", es: "El costo total $1 supera el presupuesto de $2." },
  { ru: /Интересно, но/g, en: "Interesting, but", es: "Interesante, pero" },
  { ru: /Добавлено вручную, требуется проверка радаром\./g, en: "Added by hand, waiting for a radar check.", es: "Agregado manualmente, pendiente de revisión del radar." },
];

export function localizeEngineText(text: string | null | undefined, lang: Lang): string {
  if (!text) return "";
  if (lang === "ru") {
    return text === "checkout_unverified" ? "Оформление покупки не проверено"
      : text === "completed_sales_unverified" ? "Завершённые продажи не подтверждены"
      : text;
  }
  const whole = SENTENCES.reduce((out, [ru, en, es]) => out.split(ru).join(lang === "es" ? es : en), text);
  return RULES.reduce((out, r) => out.replace(r.ru, lang === "es" ? r.es : r.en), whole);
}
