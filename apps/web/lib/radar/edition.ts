// apps/web/lib/radar/edition.ts
//
// "Morning Edition" — short editorial notes on what expert outlets are
// writing about, one issue per Miami day.
//
// The notes are written only from the headlines that formed each trend.
// The model is told to invent nothing: no prices, dates, quantities or
// stores that are not in those headlines. If the model is unavailable the
// edition still renders from the raw headlines.

import OpenAI from "openai";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { computeTrends, type Trend } from "@/lib/radar/trends";

export type NoteText = { headline: string; body: string; buying: string };

export type EditionNote = {
  key: string;
  category: string;
  imageUrl: string | null;
  sources: { name: string; url: string | null; title: string }[];
  sourceCount: number;
  ru: NoteText;
  en: NoteText;
  es: NoteText;
};

export type Edition = {
  dateKey: string; // YYYY-MM-DD in America/New_York
  generatedAt: string;
  written: boolean; // false = fallback without the writer
  intro: { ru: string; en: string; es: string };
  notes: EditionNote[];
};

const MAX_NOTES = 8;

export function miamiDateKey(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function fallbackNote(t: Trend): EditionNote {
  const title = t.mentions[0]?.title ?? t.label;
  const sources = t.mentions.map((m) => ({ name: m.source, url: m.url, title: m.title }));
  const names = sources.map((s) => s.name).join(", ");
  return {
    key: t.key,
    category: t.category,
    imageUrl: t.imageUrl,
    sources,
    sourceCount: t.sourceCount,
    ru: {
      headline: t.label,
      body: `За последние дни об этом написали ${t.sourceCount} независимых издания: ${names}. Свежий заголовок: «${title}».`,
      buying: "Дата и место продажи пока не подтверждены.",
    },
    en: {
      headline: t.label,
      body: `${t.sourceCount} independent outlets covered this in recent days: ${names}. Latest headline: “${title}”.`,
      buying: "Release date and where to buy are not confirmed yet.",
    },
    es: {
      headline: t.label,
      body: `${t.sourceCount} medios independientes escribieron sobre esto en los últimos días: ${names}. Titular más reciente: “${title}”.`,
      buying: "La fecha y el lugar de venta aún no están confirmados.",
    },
  };
}

const WRITER_INSTRUCTIONS = `You are the editor of ALERTYY's Morning Edition, a short daily briefing for collectors, buyers and resellers of scarce releases (sneakers, watches, luxury, collectibles, tech, cars).

For each topic you get the headlines that several independent expert outlets published. Write one short note per topic, in Russian, in English and in Spanish.

Hard rules:
- Use ONLY facts present in the given headlines. Never invent prices, dates, times, quantities, stores, raffles, resale values or specs.
- "headline": the product or story named precisely, with the brand (e.g. "Greubel Forsey Nano Foudroyante in titanium"). Max 70 characters. No clickbait.
- "body": 2–3 sentences. What it is and why connoisseurs are paying attention, as far as the headlines show. Plain, confident, no hype words ("insane", "must-have"), no emojis.
- "buying": one sentence about availability ONLY if a headline states a release date, price, raffle or store; quote that fact. Otherwise exactly: RU "Дата и место продажи пока не подтверждены." / EN "Release date and where to buy are not confirmed yet." / ES "La fecha y el lugar de venta aún no están confirmados."
- Russian must read as natural Russian written by a person, not a translation. Keep brand and model names in Latin script.
- Spanish must be neutral Latin American Spanish, natural and not word for word. Keep "drop", "restock" and "sneakers" as they are used by collectors.
- "intro": one sentence for the whole issue, RU, EN and ES, naming the 2–3 strongest topics.

Return JSON: {"intro":{"ru":"","en":"","es":""},"notes":[{"key":"","ru":{"headline":"","body":"","buying":""},"en":{"headline":"","body":"","buying":""},"es":{"headline":"","body":"","buying":""}}]} with notes in the same order and with the same "key" values as the input.`;

async function writeNotes(trends: Trend[]): Promise<{ intro: Edition["intro"]; notes: Map<string, Pick<EditionNote, "ru" | "en" | "es">> } | null> {
  if (!process.env.OPENAI_API_KEY || trends.length === 0) return null;
  const input = trends.map((t) => ({
    key: t.key,
    topic: t.label,
    category: t.category,
    headlines: t.mentions.map((m) => `${m.source}: ${m.title}`),
  }));
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      temperature: 0.3,
      max_tokens: 6000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: WRITER_INSTRUCTIONS },
        { role: "user", content: JSON.stringify({ topics: input }) },
      ],
    });
    const parsed = JSON.parse(completion.choices[0]?.message?.content ?? "{}");
    const notes = new Map<string, Pick<EditionNote, "ru" | "en" | "es">>();
    for (const n of Array.isArray(parsed.notes) ? parsed.notes : []) {
      const ok = (x: any) => x && typeof x.headline === "string" && typeof x.body === "string" && typeof x.buying === "string";
      if (typeof n?.key === "string" && ok(n.ru) && ok(n.en)) notes.set(n.key, { ru: n.ru, en: n.en, es: ok(n.es) ? n.es : n.en });
    }
    const intro =
      parsed.intro && typeof parsed.intro.ru === "string" && typeof parsed.intro.en === "string"
        ? { ru: parsed.intro.ru, en: parsed.intro.en, es: typeof parsed.intro.es === "string" ? parsed.intro.es : parsed.intro.en }
        : null;
    if (notes.size === 0 || !intro) return null;
    return { intro, notes };
  } catch (error) {
    console.error("edition writer failed", error);
    return null;
  }
}

async function buildEdition(dateKey: string): Promise<Edition> {
  const { trends } = await computeTrends(prisma as any, { days: 7, minSources: 2, limit: MAX_NOTES, families: ["kicks", "watches", "luxury", "collect", "fragrance"] });
  const written = await writeNotes(trends);
  const notes = trends.map((t) => {
    const base = fallbackNote(t);
    const w = written?.notes.get(t.key);
    return w ? { ...base, ru: w.ru, en: w.en, es: w.es } : base;
  });
  return {
    dateKey,
    generatedAt: new Date().toISOString(),
    written: Boolean(written),
    intro: written?.intro ?? {
      ru: "Темы, о которых за неделю независимо написали несколько экспертных изданий.",
      en: "Topics several independent expert outlets covered this week.",
      es: "Temas que varios medios expertos independientes cubrieron esta semana.",
    },
    notes,
  };
}

/** One issue per Miami day; refreshed at most every 6 hours within the day. */
export async function getEdition(): Promise<Edition> {
  const dateKey = miamiDateKey();
  const cached = unstable_cache(() => buildEdition(dateKey), ["morning-edition-3lang", dateKey], {
    revalidate: 6 * 3600,
    tags: ["morning-edition"],
  });
  return cached();
}
