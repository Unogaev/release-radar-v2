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
    "limited exclusive special anniversary version series latest next big small huge rare"
  ).split(/\s+/),
);

// Pairs that look specific but are editorial boilerplate.
const BORING_PAIRS = new Set([
  "release date", "first look", "black friday", "cyber monday", "gift guide", "hands on", "in hand",
  "on feet", "on foot", "best of", "week in", "this week", "weekend drops", "sneaker news",
]);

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
  const [a, b] = phrase.split(" ");
  let best = [a, b];
  for (let i = 0; i < base.length - 1; i++) {
    if (base[i] !== a || base[i + 1] !== b) continue;
    for (let start = i; start >= 0; start--) {
      for (let end = i + 2; end <= base.length; end++) {
        const seq = base.slice(start, end);
        if (seq.length <= best.length) continue;
        if (lists.every((l) => containsSeq(l, seq))) best = seq;
      }
    }
  }
  while (best.length > 2 && STOP.has(best[0])) best = best.slice(1);
  while (best.length > 2 && STOP.has(best[best.length - 1])) best = best.slice(0, -1);
  return best.join(" ");
}

/** Adjacent pairs of meaningful words: "jordan 4", "rtx 5090", "royal oak". */
function phrases(title: string): Set<string> {
  const t = tokens(title);
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i];
    const b = t[i + 1];
    if (STOP.has(a) || STOP.has(b)) continue;
    if (a.length < 2 && !/\d/.test(a)) continue;
    if (/^\d+$/.test(a) && /^\d+$/.test(b)) continue; // "2026 12"
    const p = `${a} ${b}`;
    if (BORING_PAIRS.has(p)) continue;
    out.add(p);
  }
  return out;
}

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
  opts: { days?: number; minSources?: number; limit?: number } = {},
): Promise<{ windowDays: number; headlines: number; publishers: number; trends: Trend[] }> {
  const days = opts.days ?? 7;
  const minSources = opts.minSources ?? 2;
  const limit = opts.limit ?? 20;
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

  // How many independent publishers use each phrase.
  const publishersByPhrase = new Map<string, Set<string>>();
  for (const r of rows) {
    for (const p of r.phrases) {
      let set = publishersByPhrase.get(p);
      if (!set) publishersByPhrase.set(p, (set = new Set()));
      set.add(r.sourceKey);
    }
  }

  // Greedy clustering: strongest phrase first, each headline used once.
  const candidates = Array.from(publishersByPhrase.entries())
    .filter(([, pubs]) => pubs.size >= minSources)
    .sort((a, b) => b[1].size - a[1].size || b[0].length - a[0].length);

  const used = new Set<Row>();
  const now = Date.now();
  const trends: Trend[] = [];

  for (const [phrase] of candidates) {
    const members = rows.filter((r) => !used.has(r) && r.phrases.has(phrase));
    const pubs = new Map<string, Row>();
    for (const m of members) if (!pubs.has(m.sourceKey)) pubs.set(m.sourceKey, m);
    if (pubs.size < minSources) continue;
    members.forEach((m) => used.add(m));

    // Label = the longest wording all publishers share around the phrase
    // ("rolex daytona" -> "Rolex Daytona Le Mans").
    const label = sharedLabel(phrase, Array.from(pubs.values()).map((m) => m.title));

    const latest = members.reduce((a, b) => (a.observedAt > b.observedAt ? a : b));
    const ageHours = (now - latest.observedAt.getTime()) / 3600_000;
    const trustSum = Array.from(pubs.values()).reduce((s, r) => s + r.trust, 0);
    const score = Math.round(pubs.size * 10 + trustSum + Math.max(0, 48 - ageHours) / 4);

    const catCount = new Map<string, number>();
    for (const m of members) catCount.set(m.category, (catCount.get(m.category) ?? 0) + 1);
    const category = Array.from(catCount.entries()).sort((a, b) => b[1] - a[1])[0][0];

    trends.push({
      key: phrase,
      label: titleCasePhrase(label),
      category,
      score,
      sourceCount: pubs.size,
      mentionCount: members.length,
      latestAt: latest.observedAt.toISOString(),
      imageUrl: members.find((m) => m.imageUrl)?.imageUrl ?? null,
      mentions: Array.from(pubs.values())
        .sort((a, b) => b.observedAt.getTime() - a.observedAt.getTime())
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
