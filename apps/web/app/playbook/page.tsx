import type { Metadata } from "next";
import { LangSwitcher } from "@/components/LangSwitcher";
import { makeTx, pick, type Lang, type Localized } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function generateMetadata(): Metadata {
  const tx = makeTx(getServerLang());
  return {
    title: tx("Speculator's Playbook — Alertyy", "Guía del revendedor — Alertyy", "Плейбук реселлера — Alertyy"),
    description: tx(
      "How experienced resellers play a drop: raffles and queues explained, account preparation, checklists, and the exit.",
      "Cómo abordan un drop los revendedores con experiencia: sorteos y filas, preparación de cuentas, listas y salida.",
      "Как опытные реселлеры берут дроп: розыгрыши и очереди, подготовка аккаунтов, чек-листы и выход из сделки."
    ),
  };
}

type Block = { h?: Localized; p?: Localized; list?: Localized[]; check?: boolean };
type GuideSection = { title: Localized; blocks: Block[] };

const SECTIONS: GuideSection[] = [
  {
    title: { en: "How drops actually work", es: "Cómo funcionan de verdad los drops", ru: "Как на самом деле устроены дропы" },
    blocks: [
      {
        h: { en: "Raffles & draws", es: "Sorteos (raffles y draws)", ru: "Розыгрыши (raffle и draw)" },
        p: { en: "The store collects entries during a set window, then picks winners at random. Speed does not help you — a correct entry does: right size, right account, and a saved payment method that will go through, because most draws charge the card automatically when you win. Enter once, then wait for the result.", es: "La tienda recibe inscripciones durante un plazo y luego elige a los ganadores al azar. La velocidad no ayuda; una inscripción correcta, sí: la talla adecuada, la cuenta adecuada y un método de pago guardado que funcione, porque la mayoría de los sorteos cobra la tarjeta automáticamente cuando ganas. Participa una vez y espera el resultado.", ru: "Магазин собирает заявки в течение определённого окна, а потом случайно выбирает победителей. Скорость не помогает, помогает правильная заявка: нужный размер, нужный аккаунт и сохранённая карта, с которой пройдёт оплата, ведь в большинстве розыгрышей деньги списываются автоматически при выигрыше. Подайте одну заявку и ждите результата." },
      },
      {
        h: { en: "First-come queues", es: "Filas por orden de llegada", ru: "Живая очередь" },
        p: { en: "Stock opens at an announced time and buyers are let through in order. Being early matters, but so does staying put: once you are in the queue, leaving the page or hammering refresh can cost you your place. When your turn comes you usually get a short window to check out, so the size and payment decisions must already be made.", es: "La venta abre a una hora anunciada y los compradores pasan en orden. Llegar temprano importa, pero también quedarse: una vez en la fila, salir de la página o recargarla sin parar puede costarte el lugar. Cuando llega tu turno sueles tener poco tiempo para pagar, así que la talla y la forma de pago deben estar decididas de antemano.", ru: "Продажа открывается в объявленное время, и покупателей пускают по порядку. Важно прийти рано, но не менее важно остаться: если уйти со страницы или постоянно её обновлять, место можно потерять. Когда подойдёт очередь, на оплату обычно дают мало времени, поэтому размер и способ оплаты выберите заранее." },
      },
      {
        h: { en: "Instant sellouts", es: "Agotados al instante", ru: "Мгновенный sold out" },
        p: { en: "Some releases skip draws and queues entirely — the product page just goes live, and popular sizes can be gone in under a minute. There is no reaction-time trick here. The only edge is preparation: signed in, default address and card saved, product page open before the time.", es: "Algunos lanzamientos no tienen sorteo ni fila: la página del producto simplemente se activa y las tallas populares pueden agotarse en menos de un minuto. No hay truco de reflejos. La única ventaja es la preparación: sesión iniciada, dirección y tarjeta guardadas, y la página abierta antes de la hora.", ru: "Иногда нет ни розыгрыша, ни очереди: страница товара просто открывается, и ходовые размеры уходят меньше чем за минуту. Секрета быстрой реакции здесь нет. Помогает только подготовка: вы вошли в аккаунт, адрес и карта сохранены, страница открыта заранее." },
      },
    ],
  },
  {
    title: { en: "Queues, explained", es: "Las filas, explicadas", ru: "Очереди: как они работают" },
    blocks: [
      {
        h: { en: "SNKRS Draw (Nike)", es: "SNKRS Draw (Nike)", ru: "SNKRS Draw (Nike)" },
        p: { en: "Limited Nike launches run as a Draw inside the SNKRS app. You enter during the entry window — one entry per account — and winners are picked after it closes and notified in the app. Your account must have a verified phone number, and a win charges your saved card automatically, so both have to be correct before you enter.", es: "Los lanzamientos limitados de Nike se hacen por sorteo (Draw) en la app SNKRS. Te inscribes durante el plazo, una vez por cuenta; los ganadores se eligen al cierre y se avisa en la app. Tu cuenta debe tener un teléfono verificado y, si ganas, se cobra automáticamente a tu tarjeta guardada, así que ambos datos deben estar correctos antes de participar.", ru: "Лимитированные релизы Nike проходят через Draw в приложении SNKRS. Заявку подают в отведённое окно, одну на аккаунт; победителей выбирают после закрытия и сообщают в приложении. В аккаунте должен быть подтверждён телефон, а при выигрыше деньги спишутся с сохранённой карты автоматически, поэтому проверьте и то и другое до подачи." },
      },
      {
        h: { en: "adidas Confirmed", es: "adidas Confirmed", ru: "adidas Confirmed" },
        p: { en: "adidas runs its limited launches as draws in the Confirmed app. Enter before the deadline, keep notifications on, and when you win, confirm in the app — the saved card is charged on the win. Miss the confirmation window and the pair goes to someone else.", es: "adidas hace sus lanzamientos limitados por sorteo en la app Confirmed. Participa antes del cierre, deja activas las notificaciones y, si ganas, confirma en la app: el cobro se hace a la tarjeta guardada. Si se te pasa el plazo para confirmar, el par va a otra persona.", ru: "adidas разыгрывает лимитированные релизы в приложении Confirmed. Подайте заявку до закрытия, не выключайте уведомления и при выигрыше подтвердите его в приложении: деньги спишутся с сохранённой карты. Если пропустить срок подтверждения, пара достанется другому." },
      },
      {
        h: { en: "Queue-it waiting rooms", es: "Salas de espera Queue-it", ru: "Комнаты ожидания Queue-it" },
        p: { en: "Many stores put a waiting room (often run by Queue-it) in front of a hot product page. Join before the start and you are placed in the pre-queue; when the sale opens, buyers are admitted in batches. Stay on the page and let it refresh itself. When you reach the front you get a limited time to complete checkout.", es: "Muchas tiendas ponen una sala de espera (a menudo de Queue-it) antes de la página de un producto muy buscado. Entra antes del inicio y quedarás en la fila previa; cuando abre la venta, los compradores pasan por grupos. Quédate en la página y deja que se actualice sola. Al llegar al frente tendrás un tiempo limitado para completar la compra.", ru: "Многие магазины ставят перед горячим товаром комнату ожидания, часто на Queue-it. Зайдите до старта и попадёте в предварительную очередь; когда продажа откроется, покупателей пускают группами. Оставайтесь на странице, она обновится сама. Когда подойдёт очередь, на оформление будет ограниченное время." },
      },
      {
        h: { en: "Kith draws", es: "Sorteos de Kith", ru: "Розыгрыши Kith" },
        p: { en: "Kith runs limited launches as draws on kith.com and in its stores. Enter once with the exact size. In-store draws are tied to you personally: if you win, bring the ID that matches the entry when you pick up.", es: "Kith hace sus lanzamientos limitados por sorteo en kith.com y en sus tiendas. Participa una vez con tu talla exacta. Los sorteos en tienda son personales: si ganas, lleva al retiro la identificación que coincide con tu inscripción.", ru: "Kith разыгрывает лимитированные релизы на kith.com и в своих магазинах. Подайте одну заявку с точным размером. Розыгрыш в магазине привязан лично к вам: при выигрыше возьмите на выдачу документ, который совпадает с заявкой." },
      },
    ],
  },
  {
    title: { en: "Prepare your accounts", es: "Prepara tus cuentas", ru: "Подготовьте аккаунты" },
    blocks: [
      {
        list: [
          { en: "Email and phone verified on every store account you plan to use — draws and queues both break on an unverified account.", es: "Email y teléfono verificados en cada cuenta que vayas a usar: con una cuenta sin verificar fallan tanto los sorteos como las filas.", ru: "Email и телефон подтверждены в каждом аккаунте, которым будете пользоваться: с неподтверждённым не сработают ни розыгрыш, ни очередь." },
          { en: "Shipping address saved and set as default, spelled the way the courier needs it; the name on the account should match your ID and your card.", es: "Dirección de envío guardada como predeterminada y escrita como la necesita el courier; el nombre de la cuenta debe coincidir con tu identificación y tu tarjeta.", ru: "Адрес доставки сохранён как основной и написан так, как нужно курьеру; имя в аккаунте совпадает с документом и картой." },
          { en: "Payment card saved as default. Check the expiry date and the bank daily limit before a big drop — a declined charge at the moment you win is the most common unforced error.", es: "Tarjeta guardada como predeterminada. Revisa el vencimiento y el límite diario del banco antes de un drop grande: un cobro rechazado justo cuando ganas es el error evitable más común.", ru: "Карта сохранена как основная. Перед крупным дропом проверьте срок действия и дневной лимит банка: отклонённый платёж в момент выигрыша — самая частая ошибка, которой легко избежать." },
          { en: "One account per store, in your own name, with your own details. That is the correct way to do it: it keeps wins from being cancelled and accounts from being banned.", es: "Una cuenta por tienda, a tu nombre y con tus datos. Es la forma correcta: evita que cancelen tus compras o bloqueen tus cuentas.", ru: "Один аккаунт на магазин, на ваше имя и с вашими данными. Это правильный путь: выигрыш не отменят, а аккаунт не заблокируют." },
          { en: "Notifications on for the apps that run draws, so a win does not expire while you are looking the other way.", es: "Notificaciones activas en las apps que hacen sorteos, para que no se te venza una victoria mientras miras a otro lado.", ru: "Уведомления включены в приложениях с розыгрышами, чтобы выигрыш не сгорел, пока вы отвлеклись." },
        ],
      },
    ],
  },
  {
    title: { en: "The 24-hour and 10-minute checklists", es: "Listas de 24 horas y de 10 minutos", ru: "Чек-листы: за 24 часа и за 10 минут" },
    blocks: [
      {
        h: { en: "24 hours before", es: "24 horas antes", ru: "За 24 часа" },
        check: true,
        list: [
          { en: "Confirm the drop time and convert it to your own time zone", es: "Confirma la hora del drop y conviértela a tu zona horaria", ru: "Уточните время дропа и переведите его в свой часовой пояс" },
          { en: "Log in to the store and check the account is verified", es: "Inicia sesión en la tienda y comprueba que la cuenta esté verificada", ru: "Войдите в аккаунт магазина и проверьте, что он подтверждён" },
          { en: "Check the saved card: expiry, daily limit, billing address", es: "Revisa la tarjeta guardada: vencimiento, límite diario y dirección de facturación", ru: "Проверьте сохранённую карту: срок, дневной лимит, платёжный адрес" },
          { en: "Decide the exact size — and the second choice if your size sells out", es: "Decide la talla exacta y una segunda opción por si se agota", ru: "Выберите точный размер и запасной, если ваш закончится" },
          { en: "Set your ceiling: the most you will pay, from completed-sales research", es: "Fija tu tope: lo máximo que pagarás, según las ventas completadas", ru: "Определите потолок: сколько максимум заплатите, исходя из завершённых продаж" },
          { en: "Decide the exit: where you would sell, and at what price it is worth it", es: "Decide la salida: dónde venderías y a qué precio vale la pena", ru: "Решите, как выйдете: где будете продавать и по какой цене это имеет смысл" },
        ],
      },
      {
        h: { en: "10 minutes before", es: "10 minutos antes", ru: "За 10 минут" },
        check: true,
        list: [
          { en: "Be online, signed in, on the product page", es: "Conéctate con la sesión iniciada y en la página del producto", ru: "Будьте онлайн, войдите в аккаунт, откройте страницу товара" },
          { en: "Phone next to you for verification codes", es: "Ten el teléfono a mano para los códigos de verificación", ru: "Держите телефон рядом для кодов подтверждения" },
          { en: "Stable connection; close anything competing for bandwidth or attention", es: "Conexión estable; cierra todo lo que consuma ancho de banda o atención", ru: "Стабильный интернет; закройте всё, что занимает канал или внимание" },
          { en: "Join the waiting room or queue as soon as it opens", es: "Entra en la sala de espera o en la fila en cuanto abra", ru: "Вставайте в комнату ожидания или очередь, как только она откроется" },
          { en: "Then nothing clever: one entry, one queue, no refresh spam", es: "Después, nada rebuscado: una inscripción, una fila, sin recargar sin parar", ru: "Дальше без хитростей: одна заявка, одна очередь, без постоянного обновления" },
        ],
      },
    ],
  },
  {
    title: { en: "The exit", es: "La salida", ru: "Выход из сделки" },
    blocks: [
      {
        p: { en: "Research completed sales, not asking prices. Asks are what sellers hope for; completed sales are what buyers actually paid. Value what you hold from completed sales — never from the lowest ask.", es: "Investiga las ventas completadas, no los precios pedidos. Lo que se pide es lo que el vendedor espera; una venta completada es lo que alguien pagó de verdad. Valora lo que tienes según las ventas completadas, nunca según la oferta más baja.", ru: "Изучайте завершённые продажи, а не цены объявлений. Объявление показывает, на что надеется продавец, завершённая продажа — сколько реально заплатили. Оценивайте вещь по завершённым продажам и никогда по самому дешёвому объявлению." },
      },
      {
        p: { en: "Count the fees before you count the profit. The big marketplaces typically take around 13% in platform and payment fees combined — check the exact fee table of the marketplace you use, then subtract shipping, packaging and returns risk. What is left is the real margin.", es: "Cuenta las comisiones antes que la ganancia. Los grandes marketplaces suelen quedarse con cerca del 13% entre comisiones de plataforma y de pago; revisa la tabla exacta del que uses y resta el envío, el empaque y el riesgo de devoluciones. Lo que queda es el margen real.", ru: "Сначала посчитайте комиссии, потом прибыль. Крупные площадки обычно берут около 13% вместе с комиссией за платёж; проверьте точные тарифы своей площадки и вычтите доставку, упаковку и риск возврата. То, что осталось, и есть реальная маржа." },
      },
      {
        h: { en: "When to sell", es: "Cuándo vender", ru: "Когда продавать" },
        p: { en: "Demand is usually strongest in the days right after a release, while resale supply is still thin — and a restock announcement can cut prices the same day. Decide your sell window before you buy, and do not turn a planned flip into an accidental collection.", es: "La demanda suele ser más fuerte en los días posteriores al lanzamiento, cuando aún hay poca reventa, y el anuncio de un restock puede bajar los precios el mismo día. Decide cuándo vas a vender antes de comprar y no conviertas una reventa planeada en una colección accidental.", ru: "Спрос обычно выше всего в первые дни после релиза, пока предложений на перепродажу мало, а анонс рестока может обрушить цену в тот же день. Решите, когда будете продавать, ещё до покупки, чтобы запланированная перепродажа не стала случайной коллекцией." },
      },
      {
        h: { en: "Shipping and packaging", es: "Envío y empaque", ru: "Доставка и упаковка" },
        p: { en: "Ship fast, and pack like the buyer paid full price — because they did: box in a box for shoes, protection for the corners, and keep the tracking number and a photo of the packed item until the money clears.", es: "Envía rápido y empaca como si el comprador hubiera pagado el precio completo, porque así fue: caja dentro de otra caja para el calzado, protección en las esquinas, y guarda el número de seguimiento y una foto del paquete hasta que recibas el dinero.", ru: "Отправляйте быстро и упаковывайте так, будто покупатель заплатил полную цену, ведь так и есть: для обуви коробка в коробке, защита на углы. Трек-номер и фото упакованной вещи храните, пока не придут деньги." },
      },
    ],
  },
  {
    title: { en: "Rules of the house", es: "Reglas de la casa", ru: "Правила дома" },
    blocks: [
      {
        list: [
          { en: "Never buy without a sold-price reference. If you cannot point to completed sales, you do not have a play — you have a guess.", es: "Nunca compres sin un precio de venta real como referencia. Si no puedes señalar ventas completadas, no tienes una jugada: tienes una corazonada.", ru: "Никогда не покупайте, не зная реальной цены продажи. Если вы не можете показать завершённые продажи, у вас не план, а догадка." },
          { en: "One clear action per drop. Before the window opens you should know whether yours is buy, enter the draw, or skip. Drops punish improvisation.", es: "Una acción clara por drop. Antes de que abra debes saber si la tuya es comprar, participar en el sorteo o dejarlo pasar. Los drops castigan la improvisación.", ru: "Одно понятное действие на дроп. До открытия окна вы должны знать: покупать, подавать заявку или пропустить. Дропы не прощают импровизации." },
          { en: "Position sizing. Only put money into a drop that you can afford to have sitting in inventory, and size the buy to your budget, not to the hype. If the margin disappears once fees and a small price dip are counted, the correct play is to skip — there is always another drop.", es: "Tamaño de la apuesta. Pon dinero solo en un drop que puedas permitirte tener parado en inventario, y ajusta la compra a tu presupuesto, no al hype. Si el margen desaparece al contar las comisiones y una pequeña caída del precio, lo correcto es dejarlo pasar: siempre hay otro drop.", ru: "Размер ставки. Вкладывайтесь только в то, что можете позволить себе держать на складе, и считайте от бюджета, а не от хайпа. Если маржа исчезает после комиссий и небольшого падения цены, правильный ход — пропустить: всегда будет следующий дроп." },
        ],
      },
    ],
  },
];

function BlockView({ block, lang }: { block: Block; lang: Lang }) {
  return (
    <div>
      {block.h && (
        <h3 className="mb-1 text-[14px] font-semibold text-[#1a1a1a]">{pick(lang, block.h)}</h3>
      )}
      {block.p && <p>{pick(lang, block.p)}</p>}
      {block.list && (
        <ul className={block.check ? "space-y-1.5" : "list-disc space-y-1.5 pl-5"}>
          {block.list.map((item) => (
            <li key={item.en} className={block.check ? "flex items-start gap-2" : undefined}>
              {block.check && (
                <span aria-hidden="true" className="mt-[1px] text-[#9ca3af]">☐</span>
              )}
              <span>{pick(lang, item)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function PlaybookPage() {
  const lang = getServerLang();
  const tx = makeTx(lang);
  return (
    <div className="min-h-screen bg-[#fafafa]">
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <div className="flex items-center justify-between gap-4">
          <Link href="/now" className="inline-flex items-center gap-1 text-[13px] text-[#6b7280] hover:text-[#1a1a1a]">
          <ArrowLeft size={14} /> {tx("Back to feed", "Volver al feed", "Назад в ленту")}
          </Link>
          <LangSwitcher />
        </div>

        <div className="pt-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#16a34a]">
            {tx("Alertyy guide", "Guía de Alertyy", "Гид Alertyy")}
          </div>
          <h1 className="mt-1 text-[28px] font-bold leading-tight text-[#1a1a1a]">
            {tx("Speculator's Playbook", "Guía del revendedor", "Плейбук реселлера")}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#374151]">
            {tx(
              "How experienced resellers actually play a drop: the mechanics of draws and queues, the preparation that decides most outcomes before the window opens, and the exit that turns a win into profit. Everything here is public, rule-abiding know-how — no bots, no multi-account tricks.",
              "Cómo abordan realmente un drop los revendedores con experiencia: la mecánica de sorteos y filas, la preparación que decide casi todo antes de que abra la venta y la salida que convierte una victoria en ganancia. Todo aquí es público y respeta las reglas: sin bots ni trucos con varias cuentas.",
              "Как опытные реселлеры на самом деле берут дроп: устройство розыгрышей и очередей, подготовка, которая решает почти всё ещё до открытия окна, и выход, который превращает удачу в прибыль. Здесь только открытые знания по правилам магазинов: без ботов и мультиаккаунтов."
            )}
          </p>
        </div>

        {SECTIONS.map((s) => (
          <section key={s.title.en} className="rounded-[16px] border border-[#e5e7eb] bg-white p-5">
            <h2 className="mb-3 text-[16px] font-semibold text-[#1a1a1a]">{pick(lang, s.title)}</h2>
            <div className="space-y-4 text-[14px] leading-relaxed text-[#374151]">
              {s.blocks.map((b, i) => (
                <BlockView key={i} block={b} lang={lang} />
              ))}
            </div>
          </section>
        ))}

        <p className="px-1 pb-6 text-[12px] leading-relaxed text-[#9ca3af]">
          {tx(
              "Retailers set their own rules for every launch, and the rules on the product page always win over any guide. Read them first.",
              "Cada tienda fija las reglas de sus lanzamientos, y las de la página del producto siempre valen más que cualquier guía. Léelas primero.",
              "Каждый магазин сам устанавливает правила запуска, и правила на странице товара всегда важнее любого гида. Сначала прочитайте их."
            )}
        </p>
      </main>
    </div>
  );
}
