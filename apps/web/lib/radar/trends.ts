// apps/web/lib/radar/trends.ts
//
// "What the experts are writing about" — a trend layer built only from
// headlines the collector already stores as Signal rows.
//
// A topic is a trend when several INDEPENDENT editorial or official sources
// mention it within the window. One shop listing a product is not a trend;
// Hypebeast + Sole Retriever + Sneaker News writing about the same shoe is.
//
// Nothing here is invented: every trend carries the headlines and links that
// produced it, so the card can show exactly who is writing.

import type { PrismaClient } from "../../generated/prisma";

export type TrendMention = {
  source: string;
  sourceUrl: string | null;
  title: string;
  url: string | null;
  observedAt: string;
  imageUrl: string | null;
};

export type Trend = {
  key: string;
  label: string;
  category: string;
  score: number;
  sourceCount: number;
  mentionCount: number;
  latestAt: string;
  imageUrl: string | null;
  mentions: TrendMention[];
};

const EDITORIAL_TYPES = new Set(["RSS", "NEWSROOM"]);

// Words that never identify a product on their own.
const STOP = new Set(
  (
    "a an the and or of for to in on at by with from into over under about as is are was were be been it its this that these those " +
    "new news first look official officially release releases released releasing drop drops dropping restock restocks date dates " +
    "price prices pricing where buy how what when why who best top more most just now here today week weekend month year " +
    "detailed images image photos photo video review reviews hands up closer look up coming soon available availability " +
    "edition editions collection collections colorway colorways pack set sets launch launches launching debut debuts unveil unveils unveiled " +
    "introduces introducing announces announced announce reveal reveals revealed teases teased tease returns return " +
    "men mens women womens kids gs ps td style styles shoe shoes sneaker sneakers watch watches car cars " +
    "deal deals sale sales off black friday cyber monday gift gifts guide holiday christmas update updates report " +
    "you your our we they he she his her their all every any some not no vs via get gets got make makes made " +
    "will can could should would may might has have had do does did one two three ref reference model models " +
    "limited exclusive special anniversary version series latest next big small huge rare " +
    "but theres there than less like looks look bringing back brings bring after before still again also only " +
    "heres whats thats its whos day days years spring summer fall autumn winter season ultimate might just could " +
    "le la les de du des un une pour avec sur dans et en au aux est son sa ses plus très tres nouveau nouvelle " +
    "cost much many way ways need needs want wants thing things people using use used plans plan wall build"
  ).split(/\s+/),
);

// Pairs that look specific but are editorial boilerplate.
const BORING_PAIRS = new Set([
  "release date", "first look", "black friday", "cyber monday", "gift guide", "hands on", "in hand",
  "on feet", "on foot", "best of", "week in", "this week", "weekend drops", "sneaker news",
  "social media", "smart home", "data center", "data centers", "ai agent", "ai agents", "ai data",
  "ai data center", "apple devices", "apple maps", "apple pay", "graphics card", "wireless charging",
  "100 mile", "no reserve",
]);

// Brand lines that cover many unrelated stories; never a trend on their own.
const UMBRELLAS = new Set([
  "air jordan", "air force", "air force 1", "air max", "nike sb", "new balance", "rolls royce", "land rover",
  "mercedes amg", "mercedes benz", "vacheron constantin", "audemars piguet", "patek philippe", "grand seiko",
  "macbook pro", "macbook air", "apple watch", "star wars", "louis vuitton", "van cleef & arpels", "a lange & sohne",
  // model lines that carry many different releases
  "nike sb dunk low", "sb dunk low", "nike dunk low", "dunk low", "nike air force 1 low", "air force 1 low",
  "air jordan 1 low", "air jordan 1", "air jordan 4", "nike air max 95", "air max 95", "air max 1", "new balance 990",
  // retailers, cities and fairs are context, not products
  "ahmed seddiqi", "seddiqi", "las vegas", "new york", "los angeles", "hong kong", "dubai watch week",
  "geneva watch days", "watches & wonders", "watches and wonders", "only watch",
]);

// Words that only name a brand or a model line, never a specific release.
const GENERIC_LINE = new Set([
  "nike", "air", "force", "max", "jordan", "dunk", "low", "high", "mid", "sb", "og", "retro", "adidas", "yeezy",
  "new", "balance", "asics", "gel", "puma", "reebok", "vans", "converse", "chuck", "taylor", "one", "pro", "plus",
  "rolex", "omega", "seiko", "tudor", "cartier", "patek", "philippe", "audemars", "piguet", "submariner", "daytona",
  "speedmaster", "royal", "oak", "nautilus", "lego", "technic", "icons", "pokemon", "labubu",
]);

// Families connoisseurs care about most get a ranking boost; general tech
// and car news must clear a higher bar.
const BOOST: Record<string, number> = { kicks: 12, watches: 12, luxury: 12, collect: 10, fragrance: 10 };
const HIGHER_BAR = new Set(["tech", "cars"]);

function clean(title: string): string {
  return title
    .split("\n")[0]
    .replace(/\[rr:[^\]]*\]/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}&+\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(title: string): string[] {
  return clean(title)
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((w) => w && w !== "x" && w !== "×");
}

function containsSeq(hay: string[], needle: string[]): boolean {
  outer: for (let i = 0; i + needle.length <= hay.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

/** Longest run of words around the phrase that every headline shares. */
function sharedLabel(phrase: string, titles: string[]): string {
  const lists = titles.map(tokens);
  const base = lists[0];
  const needle = phrase.split(" ");
  let best = needle;
  for (let i = 0; i + needle.length <= base.length; i++) {
    if (!needle.every((w, j) => base[i + j] === w)) continue;
    for (let start = i; start >= 0; start--) {
      for (let end = i + needle.length; end <= base.length; end++) {
        const seq = base.slice(start, end);
        if (seq.length <= best.length) continue;
        // Shared by most outlets (not all): keeps the brand when one headline drops it.
        const hits = lists.filter((l) => containsSeq(l, seq)).length;
        if (hits >= Math.max(2, Math.ceil(lists.length * 0.6))) best = seq;
      }
    }
  }
  while (best.length > 2 && STOP.has(best[0])) best = best.slice(1);
  while (best.length > 2 && STOP.has(best[best.length - 1])) best = best.slice(0, -1);
  return best.join(" ");
}

/**
 * Runs of 2–4 meaningful words: "jordan 4", "rtx 5090", "royal oak",
 * "air jordan 1 low". Longer runs are more specific and win clustering.
 */
function phrases(title: string): Set<string> {
  const t = tokens(title);
  const out = new Set<string>();
  const ok = (w: string) => !STOP.has(w) && (w.length >= 2 || /\d/.test(w));
  for (let i = 0; i < t.length - 1; i++) {
    if (!ok(t[i])) continue;
    for (let n = 2; n <= 4 && i + n <= t.length; n++) {
      const run = t.slice(i, i + n);
      if (!ok(run[run.length - 1]) || run.some((w) => STOP.has(w) && w !== "&")) break;
      if (run.every((w) => /^\d+$/.test(w))) continue; // "2026 12"
      if (!run.some((w) => /[a-z\p{L}]{3,}/u.test(w))) continue; // needs a real word
      const p = run.join(" ");
      if (BORING_PAIRS.has(p)) continue;
      out.add(p);
    }
  }
  return out;
}

// Categories that talk about the same kind of thing. A trend must be carried
// by 2+ publishers inside one family, so "bringing back" across a car blog and
// a tech blog does not count.
const FAMILY: Record<string, string> = {
  sneakers: "kicks", streetwear: "kicks",
  watches: "watches", luxury: "luxury", jewelry: "luxury", "chrome-hearts": "luxury", vintage: "luxury",
  technology: "tech", tech: "tech", gpu: "tech", cameras: "tech", gaming: "tech",
  lego: "collect", collectibles: "collect", sports: "collect",
  fragrance: "fragrance", cars: "cars",
};
const familyOf = (c: string) => FAMILY[c] ?? c;

function imageFromRaw(raw: string | null): string | null {
  const m = /\[rr:image=([^\]]+)\]/.exec(raw ?? "");
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}

function hostOf(url: string | null): string {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
}

function titleCasePhrase(p: string): string {
  return p.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

type Row = {
  title: string;
  url: string | null;
  observedAt: Date;
  imageUrl: string | null;
  sourceKey: string; // independent publisher
  sourceName: string;
  sourceUrl: string | null;
  category: string;
  trust: number;
  phrases: Set<string>;
};

export async function computeTrends(
  prisma: PrismaClient,
  opts: { days?: number; minSources?: number; limit?: number; families?: string[] } = {},
): Promise<{ windowDays: number; headlines: number; publishers: number; trends: Trend[] }> {
  const days = opts.days ?? 7;
  const minSources = opts.minSources ?? 2;
  const limit = opts.limit ?? 20;
  const onlyFamilies = opts.families ? new Set(opts.families) : null;
  const since = new Date(Date.now() - days * 24 * 3600 * 1000);

  const signals = await prisma.signal.findMany({
    where: {
      observedAt: { gte: since },
      source: { sourceType: { in: Array.from(EDITORIAL_TYPES) }, isEnabled: true },
    },
    select: {
      rawText: true,
      url: true,
      observedAt: true,
      source: { select: { id: true, name: true, url: true, category: true, trustLevel: true } },
    },
    orderBy: { observedAt: "desc" },
    take: 3000,
  });

  const rows: Row[] = [];
  const seenTitle = new Set<string>();
  for (const s of signals) {
    // Deal feeds measure discounts, not expert interest.
    if (s.source.category === "clearance") continue;
    if (onlyFamilies && !onlyFamilies.has(familyOf(s.source.category))) continue;
    const title = clean(s.rawText ?? "");
    if (title.length < 8) continue;
    const dedupe = `${s.source.id}::${title.toLowerCase()}`;
    if (seenTitle.has(dedupe)) continue;
    seenTitle.add(dedupe);
    rows.push({
      title,
      url: s.url,
      observedAt: s.observedAt,
      imageUrl: imageFromRaw(s.rawText),
      // Two feeds of the same publisher must not count as two opinions.
      sourceKey: hostOf(s.source.url) || s.source.id,
      sourceName: s.source.name,
      sourceUrl: s.source.url,
      category: s.source.category,
      trust: s.source.trustLevel ?? 3,
      phrases: phrases(title),
    });
  }

  // Independent publishers per phrase, counted inside each category family.
  const pubsByPhraseFamily = new Map<string, Set<string>>();
  for (const r of rows) {
    const fam = familyOf(r.category);
    for (const p of r.phrases) {
      const k = `${fam}|${p}`;
      let set = pubsByPhraseFamily.get(k);
      if (!set) pubsByPhraseFamily.set(k, (set = new Set()));
      set.add(r.sourceKey);
    }
  }

  // Most specific wording first (longer runs), then breadth of coverage.
  const candidates = Array.from(pubsByPhraseFamily.entries())
    .filter(([k, pubs]) => pubs.size >= (HIGHER_BAR.has(k.split("|")[0]) ? minSources + 1 : minSources))
    .map(([k, pubs]) => {
      const [fam, phrase] = k.split("|");
      return { fam, phrase, n: phrase.split(" ").length, pubs: pubs.size };
    })
    .sort((a, b) => b.n - a.n || b.pubs - a.pubs);

  const used = new Set<Row>();
  const now = Date.now();
  const trends: Trend[] = [];

  for (const { fam, phrase } of candidates) {
    const members = rows.filter((r) => !used.has(r) && familyOf(r.category) === fam && r.phrases.has(phrase));
    const pubs = new Map<string, Row>();
    for (const m of members) if (!pubs.has(m.sourceKey)) pubs.set(m.sourceKey, m);
    if (pubs.size < (HIGHER_BAR.has(fam) ? minSources + 1 : minSources)) continue;

    // Label = the longest wording all publishers share around the phrase
    // ("rolex daytona" -> "Rolex Daytona Le Mans").
    const label = sharedLabel(phrase, Array.from(pubs.values()).map((m) => m.title));

    // A bare brand line ("Air Jordan", "Mercedes AMG") covering many unrelated
    // stories is an umbrella, not a trend. Leave those headlines for more
    // specific topics.
    const words = label.split(" ");
    if (UMBRELLAS.has(label)) continue;
    // A bare model line ("nike air force 1", "air max") names no specific release.
    if (words.every((w) => GENERIC_LINE.has(w) || /^\d+$/.test(w))) continue;
    // Version slugs like "tvos 27 3", "gpt 6 3 astra" are software, not goods.
    if (/\b\d+ \d+\b/.test(label) && !/\d{3,}/.test(label)) continue;
    // Software and AI news is not something a buyer can buy.
    if (/\b(ai|app|apps|software|ios|android|chatgpt|gemini|copilot|update)\b/.test(label) || label === "nano banana" || label.startsWith("nano banana")) continue;
    if (words.length <= 2 && members.length >= pubs.size + 2) continue;
    members.forEach((m) => used.add(m));

    const latest = members.reduce((a, b) => (a.observedAt > b.observedAt ? a : b));
    const ageHours = (now - latest.observedAt.getTime()) / 3600_000;
    const trustSum = Array.from(pubs.values()).reduce((s, r) => s + r.trust, 0);
    const score = Math.round(pubs.size * 10 + trustSum + Math.max(0, 48 - ageHours) / 4 + (BOOST[fam] ?? 0));

    const catCount = new Map<string, number>();
    for (const m of members) catCount.set(m.category, (catCount.get(m.category) ?? 0) + 1);
    const category = Array.from(catCount.entries()).sort((a, b) => b[1] - a[1])[0][0];

    const byDate = Array.from(pubs.values()).sort((a, b) => b.observedAt.getTime() - a.observedAt.getTime());
    const lead = byDate.find((r) => r.imageUrl) ?? byDate[0];
    trends.push({
      key: phrase,
      label: titleCasePhrase(label),
      category,
      score,
      sourceCount: pubs.size,
      mentionCount: members.length,
      latestAt: latest.observedAt.toISOString(),
      // The picture must belong to the headline shown first: lead with the
      // newest outlet that has an image, so image and headline always match.
      imageUrl: lead?.imageUrl ?? null,
      mentions: Array.from(pubs.values())
        .sort((a, b) => (a === lead ? -1 : b === lead ? 1 : b.observedAt.getTime() - a.observedAt.getTime()))
        .map((m) => ({
          source: m.sourceName,
          sourceUrl: m.sourceUrl,
          title: m.title,
          url: m.url,
          observedAt: m.observedAt.toISOString(),
          imageUrl: m.imageUrl,
        })),
    });
  }

  trends.sort((a, b) => b.score - a.score);
  return {
    windowDays: days,
    headlines: rows.length,
    publishers: new Set(rows.map((r) => r.sourceKey)).size,
    trends: trends.slice(0, limit),
  };
}
