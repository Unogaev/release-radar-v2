import { makeTx, pick } from "@/lib/lang";
import { getServerLang } from "@/lib/serverLang";
import { SignOutButton } from "@/components/SignOutButton";
import { getOwnerId } from "@/lib/session";
import Link from "next/link";

const SECTIONS = [
  {
    href: "/now",
    title: { en: "Now", es: "Ahora", ru: "Сейчас" },
    description: { en: "The live board — urgent signals, top opportunities and restocks happening right now.", es: "El tablero en vivo: señales urgentes, mejores oportunidades y restocks del momento.", ru: "Живая доска: срочные сигналы, лучшие возможности и рестоки прямо сейчас." },
  },
  {
    href: "/earn",
    title: { en: "Earn", es: "Ganar", ru: "Заработать" },
    description: { en: "Open client requests: source the item, deliver it and get paid.", es: "Pedidos abiertos: consigue el artículo, entrégalo y cobra.", ru: "Открытые запросы клиентов: найдите товар, передайте его и получите оплату." },
  },
  {
    href: "/calendar",
    title: { en: "Calendar", es: "Calendario", ru: "Календарь" },
    description: { en: "Upcoming release dates and announced drops in one schedule.", es: "Próximos lanzamientos y drops anunciados en una sola agenda.", ru: "Даты ближайших релизов и анонсированных дропов в одном расписании." },
  },
  {
    href: "/sources",
    title: { en: "Sources", es: "Fuentes", ru: "Источники" },
    description: { en: "Every watcher and feed Alertyy follows, with live health status.", es: "Todas las fuentes que sigue Alertyy, con su estado actual.", ru: "Все источники, за которыми следит Alertyy, и их состояние." },
  },
  {
    href: "/playbook",
    title: { en: "Playbook", es: "Guía", ru: "Плейбук" },
    description: { en: "The speculator's playbook — how a raw signal becomes a profitable flip.", es: "La guía del revendedor: cómo una señal se convierte en una reventa rentable.", ru: "Плейбук реселлера: как сигнал превращается в прибыльную перепродажу." },
  },
  {
    href: "/requests/new",
    title: { en: "New request", es: "Nuevo pedido", ru: "Новый запрос" },
    description: { en: "Post a new client request for an item you want sourced for you.", es: "Publica un pedido del artículo que quieres que te consigan.", ru: "Оставьте запрос на вещь, которую нужно для вас достать." },
  },
  {
    href: "/notifications",
    title: { en: "Notifications", es: "Notificaciones", ru: "Уведомления" },
    description: { en: "Push alerts for urgent signals, restocks and releases you follow.", es: "Alertas de señales urgentes, restocks y lanzamientos que sigues.", ru: "Push о срочных сигналах, рестоках и релизах, за которыми вы следите." },
  },
];

export default async function MenuPage() {
  const owner = await getOwnerId();
  const lang = getServerLang();
  const tx = makeTx(lang);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl text-rr-text">{tx("Menu", "Menú", "Меню")}</h1>
        <p className="mt-1 text-sm text-rr-text-dim">{tx("Every section of Alertyy in one place.", "Todas las secciones de Alertyy en un solo lugar.", "Все разделы Alertyy в одном месте.")}</p>
      </header>

      <nav className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block rounded-2xl border border-rr-frame bg-rr-surface p-5 transition-colors hover:border-rr-accent/40"
          >
            <div className="font-medium text-rr-text">
              {pick(lang, section.title)} <span className="text-rr-accent">→</span>
            </div>
            <p className="mt-1 text-sm text-rr-text-dim">{pick(lang, section.description)}</p>
          </Link>
        ))}
      </nav>

      <footer className="flex flex-wrap gap-x-6 gap-y-2 border-t border-rr-frame pt-4 text-sm text-rr-text-dim">
        {owner ? (
          <>
            <Link href="/purchases" className="underline underline-offset-4 hover:text-rr-text">{tx("My purchases", "Mis compras", "Мои покупки")}</Link>
            <Link href="/settings" className="underline underline-offset-4 hover:text-rr-text">{tx("Settings", "Ajustes", "Настройки")}</Link>
            <SignOutButton />
          </>
        ) : (
          <Link href="/login" className="underline underline-offset-4 hover:text-rr-text">{tx("Owner sign-in", "Acceso del propietario", "Вход для владельца")}</Link>
        )}
      </footer>
    </div>
  );
}
