// apps/web/lib/buyers.ts
//
// Known buyers, resellers and insiders worth following. Curated by hand:
// every handle below was checked against a published source (listed in
// `verifiedBy`) — no invented accounts, no made-up follower counts.
// Add new entries the same way: real public account + a source.

export type Buyer = {
  name: string;
  handle: string; // without @
  platform: "instagram" | "youtube" | "x";
  niche: "sneakers" | "watches" | "luxury";
  city: string;
  role: { ru: string; en: string };
  why: { ru: string; en: string };
  verifiedBy: string; // URL of the publication that names this account
};

export const BUYERS: Buyer[] = [
  {
    name: "Benjamin Kickz",
    handle: "benjaminkickz",
    platform: "instagram",
    niche: "sneakers",
    city: "Miami",
    role: { ru: "Реселлер, «sneaker plug»", en: "Reseller, sneaker plug" },
    why: {
      ru: "Поставляет редкие пары знаменитостям. По его закупкам видно, на какие релизы рынок ставит заранее.",
      en: "Supplies rare pairs to celebrities; his buys show which releases the market bets on early.",
    },
    verifiedBy: "https://www.complex.com/sneakers/a/cmplxvictor-deng/benjamin-kickz-responds-to-criticism-over-viral-sneaker-photo",
  },
  {
    name: "Flight Club",
    handle: "flightclub",
    platform: "instagram",
    niche: "sneakers",
    city: "New York · LA · Miami",
    role: { ru: "Консигнация кроссовок", en: "Sneaker consignment" },
    why: {
      ru: "Крупнейшая консигнация: что выставляют на полку и по какой цене — живой срез вторичного рынка.",
      en: "Major consignment shop: what hits their wall and at what price is a live read on resale.",
    },
    verifiedBy: "https://blog.vendoo.co/best-websites-social-accounts-sneaker-resellers-need-to-follow",
  },
  {
    name: "DeadLaced",
    handle: "deadlaced",
    platform: "instagram",
    niche: "sneakers",
    city: "Online",
    role: { ru: "Реселлер", en: "Reseller" },
    why: {
      ru: "Аккаунт из подборок «кого читать реселлеру»: быстро показывает, что берут после дропа.",
      en: "Listed among accounts resellers follow; shows what moves right after a drop.",
    },
    verifiedBy: "https://blog.vendoo.co/best-websites-social-accounts-sneaker-resellers-need-to-follow",
  },
  {
    name: "Wrist Aficionado",
    handle: "wristaficionado",
    platform: "instagram",
    niche: "watches",
    city: "Miami Beach · New York · Beverly Hills",
    role: { ru: "Дилер часов (вторичный рынок)", en: "Pre-owned watch dealer" },
    why: {
      ru: "Вырос из Instagram в бутики, включая Setai в Майами. По их витрине видно, какие референсы сейчас ликвидны.",
      en: "Grew from Instagram into boutiques incl. the Setai, Miami; their stock shows which references are liquid.",
    },
    verifiedBy: "https://wristaficionado.com/pages/miami",
  },
  {
    name: "Teddy Baldassarre",
    handle: "teddybaldassarre",
    platform: "instagram",
    niche: "watches",
    city: "Cleveland",
    role: { ru: "Медиа и официальный дилер", en: "Media & authorized dealer" },
    why: {
      ru: "Крупнейший видеоблогер о часах. Его обзоры двигают спрос на новые релизы.",
      en: "The largest watch video creator; his coverage moves demand for new releases.",
    },
    verifiedBy: "https://robbreport.com.au/watches/watch-this-space-teddy-baldassarre",
  },
  {
    name: "Omar Traboulsi",
    handle: "thewrongwrist",
    platform: "instagram",
    niche: "watches",
    city: "Global",
    role: { ru: "Коллекционер", en: "Collector" },
    why: {
      ru: "Большая коллекция редких часов. Полезно смотреть, что ценят серьёзные коллекционеры.",
      en: "Deep collection of rare watches; a read on what serious collectors value.",
    },
    verifiedBy: "https://www.tatlerasia.com/style/watches/best-luxury-watch-accounts-to-follow-on-instagram",
  },
  {
    name: "Privé Porter",
    handle: "priveporter",
    platform: "instagram",
    niche: "luxury",
    city: "Florida · New York",
    role: { ru: "Реселлер Hermès Birkin и Kelly", en: "Hermès Birkin & Kelly reseller" },
    why: {
      ru: "Почти весь бизнес идёт через Instagram, клиенты в ~50 странах. Эталон цен на Birkin и Kelly.",
      en: "Runs most of its business on Instagram with clients in ~50 countries; a benchmark for Birkin and Kelly prices.",
    },
    verifiedBy: "https://www.prnewswire.com/news-releases/start-up-prive-porter-rises-to-no-1-global-purveyor-of-rare-hermes-bags-and-moves-to-nyc-300449065.html",
  },
];

export function buyerUrl(b: Buyer): string {
  if (b.platform === "youtube") return `https://www.youtube.com/@${b.handle}`;
  if (b.platform === "x") return `https://x.com/${b.handle}`;
  return `https://www.instagram.com/${b.handle}/`;
}
