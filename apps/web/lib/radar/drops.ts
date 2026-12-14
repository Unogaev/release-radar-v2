// apps/web/lib/radar/drops.ts
//
// "Drops & anticipation" — what is about to release, built from the release
// headlines expert outlets publish ("Air Jordan 11 'Space Jam' Releases
// December 13"). Each drop keeps the outlets that reported it, so hype is
// simply how many independent outlets are covering the same release.
//
// Dates are taken only from headline text. When a headline gives a season
// ("Holiday 2026") the drop is listed as expected, never with a made-up day.

import type { PrismaClient } from "../../generated/prisma";

export type DropSource = { name: string; url: string | null; title: string; observedAt: string };

export type Drop = {
  key: string;
  label: string;
  category: string;
  /** YYYY-MM-DD (calendar day of the release as reported) or null */
  date: string | null;
  /** Human period when only a season/month is known: "Holiday 2026" */
  period: string | null;
  kind: "release" | "restock" | "raffle";
  hype: number; // independent outlets
  imageUrl: string | null;
  sources: DropSource[];
};

const DROP_SOURCE_CATEGORIES = new Set([
  "sneakers", "streetwear", "lego", "collectibles", "luxury", "fragrance", "watches", "gaming",
]);

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, janvier: 1, feb: 2, february: 2, fevrier: 2, février: 2, mar: 3, march: 3, mars: 3,
  apr: 4, april: 4, avril: 4, may: 5, mai: 5, jun: 6, june: 6, juin: 6, jul: 7, july: 7, juillet: 7,
  aug: 8, august: 8, aout: 8, août: 8, sep: 9, sept: 9, september: 9, septembre: 9, oct: 10, october: 10, octobre: 10,
  nov: 11, november: 11, novembre: 11, dec: 12, december: 12, decembre: 12, décembre: 12,
};
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
const WEEKDAYS: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
};

// A headline must say something about a release to count as a drop.
const DROP_WORDS =
  /\b(release date|releases?|releasing|drops?|dropping|restocks?|restocking|raffle|launch(?:es|ing)?|arrives?|arriving|coming|pre-?order|available|sortie|sort le|disponible|date de sortie)\b/i;
const NOT_A_DROP = /\b(review|recap|best of|ranking|ranked|interview|podcast|history of|deals?|sale|discount|price drop|on sale|% off|stock market|earnings|best releases|releases this week|this week[’']?s|roundup|round-up|k-drama|drama|episodes?|streaming|to stream|movie|film|tv series|trailer)\b/i;
// Games are only drops when they are physical/collectible.
const GAMING_PHYSICAL = /\b(console|controller|bundle|limited|collector[’']?s|edition|amiibo|handheld|steelbook)\b/i;

// Where the product name ends in a release headline.
const LABEL_CUT =
  /\s+(?:release date|releases?|releasing|drops?|dropping|restocks?|restocking|raffles?|launch(?:es|ing)?|arrives?|arriving|is coming|coming|returns?|officially|now available|available|is available|surfaces|revealed|unveiled|gets a|gets|has a|will|for|in |on |this |next |sortie|sort |disponible|arrive|débarque|date de sortie)\b.*$/i;
const LABEL_PREFIX =
  /^(?:official (?:images|look)|first look|detailed look|closer look|where to buy|release reminder|raffle|restock alert|restock|on-foot look|in-hand look|now available|update|sneaker news)\s*[:|–-]\s*/i;

function cleanTitle(raw: string): string {
  return raw
    .split("\n")[0]
    .replace(/\[rr:[^\]]*\]/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;|&rsquo;/g, "’")
    .replace(/&#8216;|&lsquo;/g, "‘")
    .replace(/&#822[01];|&[lr]dquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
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

function etParts(d: Date): { y: number; m: number; d: number; wd: number } {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric", weekday: "short",
  }).formatToParts(d);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  const wdMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")), wd: wdMap[get("weekday")] ?? 0 };
}

const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function addDays(y: number, m: number, d: number, n: number): string {
  const t = new Date(Date.UTC(y, m - 1, d + n, 12));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Calendar date or season mentioned in a headline, relative to when it was published. */
export function parseWhen(title: string, publishedAt: Date): { date: string | null; period: string | null } {
  const t = title.toLowerCase().normalize("NFC");
  const pub = etParts(publishedAt);

  const pickYear = (m: number, d: number, explicit?: number) => {
    if (explicit) return explicit;
    // A month/day well before publication means next year ("Jan 10" in December).
    const candidate = new Date(Date.UTC(pub.y, m - 1, d));
    const pubDate = new Date(Date.UTC(pub.y, pub.m - 1, pub.d));
    return candidate.getTime() < pubDate.getTime() - 60 * 86400_000 ? pub.y + 1 : pub.y;
  };
  const valid = (m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= 31;

  // "December 20", "Dec. 20th, 2026"
  let m = new RegExp(`\\b(${MONTH_RE})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?\\b`, "i").exec(t);
  if (m) {
    const mo = MONTHS[m[1]];
    const d = Number(m[2]);
    if (valid(mo, d)) return { date: iso(pickYear(mo, d, m[3] ? Number(m[3]) : undefined), mo, d), period: null };
  }
  // "20 décembre", "le 20 decembre 2026"
  m = new RegExp(`\\b(\\d{1,2})(?:er)?\\s+(${MONTH_RE})(?:\\s+(20\\d\\d))?\\b`, "i").exec(t);
  if (m) {
    const mo = MONTHS[m[2]];
    const d = Number(m[1]);
    if (valid(mo, d)) return { date: iso(pickYear(mo, d, m[3] ? Number(m[3]) : undefined), mo, d), period: null };
  }
  // "12/20" (US style, only with a drop word nearby — caller already ensured)
  m = /\b(\d{1,2})\/(\d{1,2})(?:\/(20\d\d))?\b/.exec(t);
  if (m) {
    const mo = Number(m[1]);
    const d = Number(m[2]);
    if (valid(mo, d)) return { date: iso(pickYear(mo, d, m[3] ? Number(m[3]) : undefined), mo, d), period: null };
  }
  // Relative words
  if (/\b(today|aujourd'hui|aujourd’hui)\b/.test(t)) return { date: iso(pub.y, pub.m, pub.d), period: null };
  if (/\b(tomorrow|demain)\b/.test(t)) return { date: addDays(pub.y, pub.m, pub.d, 1), period: null };
  m = /\b(?:this|next|ce|cette)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday|dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)\b/.exec(t);
  if (m) {
    const target = WEEKDAYS[m[1]];
    let diff = (target - pub.wd + 7) % 7;
    if (diff === 0) diff = 7;
    if (/\bnext\b/.test(m[0]) && diff < 7) diff += 0; // "next Friday" ~ the coming one in headlines
    return { date: addDays(pub.y, pub.m, pub.d, diff), period: null };
  }
  if (/\bthis weekend\b|\bce week-?end\b/.test(t)) {
    const diff = (6 - pub.wd + 7) % 7;
    return { date: addDays(pub.y, pub.m, pub.d, diff), period: null };
  }
  // Seasons / months / years
  m = /\b(holiday|spring|summer|fall|autumn|winter|early|late|mid)\s+(20\d\d)\b/.exec(t);
  if (m) {
    const word = m[1] === "autumn" ? "fall" : m[1];
    return { date: null, period: `${word[0].toUpperCase()}${word.slice(1)} ${m[2]}` };
  }
  m = new RegExp(`\\b(${MONTH_RE})\\s+(20\\d\\d)\\b`, "i").exec(t);
  if (m) {
    const mo = MONTHS[m[1]];
    const name = new Date(Date.UTC(2000, mo - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    return { date: null, period: `${name} ${m[2]}` };
  }
  return { date: null, period: null };
}

/** Product name from a release headline. */
export function dropLabel(title: string): string {
  let s = title.replace(LABEL_PREFIX, "");
  // "Brand X: Model Y Release Date" -> keep both sides unless the left is boilerplate
  s = s.replace(LABEL_CUT, "");
  s = s.split(/\s[|–—]\s/)[0];
  s = s.replace(/[\s,:;.!?-]+$/g, "").trim();
  return s.length >= 6 ? s : title;
}

const STOP = new Set(["the", "a", "an", "and", "x", "×", "for", "with", "of", "de", "la", "le", "les", "du", "des", "nike", "men's", "womens", "women's", "gs"]);
function tokenSet(label: string): Set<string> {
  return new Set(
    label
      .toLowerCase()
      .replace(/[“”"‘’'`«»()]/g, " ")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w && !STOP.has(w)),
  );
}
/** The colorway nickname in quotes: “Space Jam”, 'Georgetown'. */
function nickname(label: string): string | null {
  const m = /[“"‘'«]([^”"’'»]{2,40})[”"’'»]/.exec(label);
  return m ? m[1].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() : null;
}
function similar(a: Set<string>, b: Set<string>): boolean {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const union = a.size + b.size - inter;
  return union > 0 && inter / union >= 0.5 && inter >= 2;
}

type Cand = {
  label: string;
  nick: string | null;
  tokens: Set<string>;
  date: string | null;
  period: string | null;
  kind: Drop["kind"];
  category: string;
  publisher: string;
  source: DropSource;
  imageUrl: string | null;
  observedAt: Date;
};

export async function computeDrops(
  prisma: PrismaClient,
  opts: { days?: number; limit?: number } = {},
): Promise<{ upcoming: Drop[]; expected: Drop[]; scanned: number }> {
  const days = opts.days ?? 21;
  const limit = opts.limit ?? 12;
  const since = new Date(Date.now() - days * 86400_000);

  const signals = await prisma.signal.findMany({
    where: {
      observedAt: { gte: since },
      source: { sourceType: { in: ["RSS", "NEWSROOM"] }, isEnabled: true, category: { in: Array.from(DROP_SOURCE_CATEGORIES) } },
    },
    select: {
      rawText: true,
      url: true,
      observedAt: true,
      source: { select: { id: true, name: true, url: true, category: true } },
    },
    orderBy: { observedAt: "desc" },
    take: 3000,
  });

  const cands: Cand[] = [];
  for (const s of signals) {
    const title = cleanTitle(s.rawText ?? "");
    if (title.length < 10 || !DROP_WORDS.test(title) || NOT_A_DROP.test(title)) continue;
    if (s.source.category === "gaming" && !GAMING_PHYSICAL.test(title)) continue;
    const when = parseWhen(title, s.observedAt);
    const label = dropLabel(title);
    const tokens = tokenSet(label);
    if (tokens.size < 2) continue;
    const lower = title.toLowerCase();
    const kind: Drop["kind"] = /restock/.test(lower) ? "restock" : /raffle/.test(lower) ? "raffle" : "release";
    cands.push({
      label,
      nick: nickname(label),
      tokens,
      date: when.date,
      period: when.period,
      kind,
      category: s.source.category,
      publisher: hostOf(s.source.url) || s.source.id,
      source: { name: s.source.name, url: s.url, title, observedAt: s.observedAt.toISOString() },
      imageUrl: imageFromRaw(s.rawText),
      observedAt: s.observedAt,
    });
  }

  // Group the same release across outlets.
  const groups: Cand[][] = [];
  for (const c of cands) {
    // Same model line with a different nickname is a different release.
    const g = groups.find((grp) =>
      grp.some((x) => similar(x.tokens, c.tokens) && !(x.nick && c.nick && x.nick !== c.nick)),
    );
    if (g) g.push(c);
    else groups.push([c]);
  }

  const today = (() => {
    const p = etParts(new Date());
    return iso(p.y, p.m, p.d);
  })();

  const drops: Drop[] = groups.map((g) => {
    // Most common reported date wins; ties -> the latest report.
    const dateVotes = new Map<string, number>();
    for (const c of g) if (c.date) dateVotes.set(c.date, (dateVotes.get(c.date) ?? 0) + 1);
    const byRecency = [...g].sort((a, b) => b.observedAt.getTime() - a.observedAt.getTime());
    let date: string | null = null;
    if (dateVotes.size) {
      const max = Math.max(...dateVotes.values());
      date = byRecency.find((c) => c.date && dateVotes.get(c.date) === max)?.date ?? null;
    }
    const period = date ? null : byRecency.find((c) => c.period)?.period ?? null;
    const pubs = new Map<string, Cand>();
    for (const c of byRecency) if (!pubs.has(c.publisher)) pubs.set(c.publisher, c);
    // The shortest label is usually the cleanest product name.
    const label = [...g].sort((a, b) => a.label.length - b.label.length)[0].label;
    const kinds = new Set(g.map((c) => c.kind));
    return {
      key: Array.from(g[0].tokens).sort().join("-"),
      label,
      category: g[0].category,
      date,
      period,
      kind: kinds.has("restock") ? "restock" : kinds.has("raffle") ? "raffle" : "release",
      hype: pubs.size,
      imageUrl: byRecency.find((c) => c.imageUrl)?.imageUrl ?? null,
      sources: Array.from(pubs.values()).map((c) => c.source),
    };
  });

  const upcoming = drops
    .filter((d) => d.date && d.date >= today)
    .sort((a, b) => (a.date! < b.date! ? -1 : a.date! > b.date! ? 1 : b.hype - a.hype))
    .slice(0, limit);
  const nowP = etParts(new Date());
  const MONTH_NAMES = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  const periodStillAhead = (p: string) => {
    const [w, y] = p.toLowerCase().split(" ");
    const year = Number(y);
    if (year > nowP.y) return true;
    if (year < nowP.y) return false;
    const mi = MONTH_NAMES.indexOf(w);
    if (mi >= 0) return mi + 1 >= nowP.m;
    const seasonEnd: Record<string, number> = { early: 4, spring: 5, mid: 8, summer: 8, fall: 11, late: 12, holiday: 12, winter: 12 };
    return (seasonEnd[w] ?? 12) >= nowP.m;
  };
  const expected = drops
    .filter((d) => !d.date && d.period && periodStillAhead(d.period))
    .sort((a, b) => b.hype - a.hype)
    .slice(0, 8);

  return { upcoming, expected, scanned: cands.length };
}
