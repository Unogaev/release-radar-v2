import { prisma } from "@/lib/prisma";
import { DecisionStatus } from "@domain/decision/types";
import type { FeedPayload, RadarCategory, Signal, SignalStatus, SourceHealth } from "./types";
import type { NewsItem } from "./types";
import { decodeHtmlEntities } from "./text";
import { readFeedCards } from "./feedCards";
import { VERIFIED_RELEASES } from "./verifiedReleases";
import { isWomenswearTitle } from "./womenswearExclusion";

function signalHeadline(rawText: string | null | undefined) {
  const cleaned = decodeHtmlEntities((rawText ?? "").replace(/\n\[rr:image=[^\]]+\]\s*$/i, "").trim());
  if (!cleaned || cleaned === "[object Object]" || /^\[object [^\]]+\]$/.test(cleaned)) return "";
  const jsonProduct = extractJsonProduct(cleaned);
  if (jsonProduct) return headlineFromJsonProduct(jsonProduct);
  if (cleaned.startsWith("{") || cleaned.startsWith("[")) return "";
  return cleaned;
}

/**
 * Some signals store a serialized object in rawText instead of a headline:
 * a Shopify product JSON blob from a store adapter, or a title value that
 * was stringified from an object at ingest ("[object Object]"). Neither may
 * ever be shown as a headline. Extract a human title when the payload
 * carries one: a JSON `title` (with its `vendor`), or a title value that is
 * itself an object with text/url fields. Returns null when rawText is not a
 * JSON object at all, and empty fields when it is JSON without a title.
 */
function titleTextFromValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = titleTextFromValue(item);
      if (text) return text;
    }
    return "";
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["text", "title", "headline", "name", "label", "value"]) {
      const text = titleTextFromValue(record[key]);
      if (text) return text;
    }
    for (const key of ["url", "href", "link"]) {
      if (typeof record[key] === "string") return (record[key] as string).trim();
    }
  }
  return "";
}

function extractJsonProduct(rawText: string | null | undefined): { title: string; vendor: string } | null {
  const raw = (rawText ?? "").replace(/\n\[rr:image=[^\]]+\]\s*$/i, "").trim();
  if (!raw.startsWith("{")) return null;
  let title = "";
  let vendor = "";
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;
    title = titleTextFromValue(parsed.title ?? parsed.name ?? parsed.headline);
    vendor = typeof parsed.vendor === "string" ? parsed.vendor.trim() : typeof parsed.brand === "string" ? parsed.brand.trim() : "";
  } catch {
    /* truncated blob: salvage the title/vendor fields with a targeted match */
    title = raw.match(/"title"\s*:\s*"([^"]+)"/)?.[1]?.trim() ?? "";
    vendor = raw.match(/"(?:vendor|brand)"\s*:\s*"([^"]+)"/)?.[1]?.trim() ?? "";
  }
  if (!title && !vendor) return null;
  return { title, vendor };
}

function headlineFromJsonProduct(product: { title: string; vendor: string }): string {
  const title = product.title.trim();
  if (!title) return "";
  if (!product.vendor) return title;
  return title.toLowerCase().startsWith(product.vendor.toLowerCase()) ? title : `${product.vendor} ${title}`;
}

function normalizeProductText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

/**
 * Some page-discovery signals carry no title — only the source URL. A raw
 * URL is not a headline, so derive one from the URL path instead of showing
 * it (e.g. "…/limited-sale-event" → "Limited Sale Event — Mattel Creations").
 */
function readableHeadline(rawText: string | null | undefined, url: string | null | undefined, sourceName: string) {
  const base = (signalHeadline(rawText) || "").slice(0, 140);
  const looksLikeUrl = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(base);
  if (base && !looksLikeUrl) return base;
  const candidate = url || (/^https?:\/\//i.test(base) ? base : "");
  try {
    const parsed = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    const slug = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
    const words = slug.replace(/[-_]+/g, " ").replace(/\.[a-z0-9]+$/i, "").trim();
    if (words) return `${titleCase(words)} — ${sourceName}`.slice(0, 140);
  } catch {
    /* fall through to the honest fallback below */
  }
  return (sourceName ? `Update from ${sourceName}` : "New signal detected").slice(0, 140);
}

function embeddedSignalImage(rawText: string | null | undefined): string | null {
  const encoded = rawText?.match(/\n\[rr:image=([^\]]+)\]\s*$/i)?.[1];
  if (!encoded) return null;
  try { return decodeURIComponent(encoded); } catch { return null; }
}

const STATUS_MAP: Record<string, { bucket: SignalStatus; kindLabel: string; extraCategory?: RadarCategory }> = {
  [DecisionStatus.BUY_NOW]: { bucket: "buy", kindLabel: "now" },
  [DecisionStatus.CONTACT_DEALER]: { bucket: "buy", kindLabel: "now" },
  [DecisionStatus.SOURCE_NOW]: { bucket: "buy", kindLabel: "now" },
  [DecisionStatus.APPLY_NOW]: { bucket: "apply", kindLabel: "now" },
  [DecisionStatus.APPLY_RESERVE]: { bucket: "prepare", kindLabel: "soon", extraCategory: "soon" },
  [DecisionStatus.RESERVE_PICKUP]: { bucket: "prepare", kindLabel: "soon", extraCategory: "soon" },
  [DecisionStatus.PREPARE]: { bucket: "prepare", kindLabel: "soon", extraCategory: "soon" },
  [DecisionStatus.VERIFY]: { bucket: "watch", kindLabel: "verify", extraCategory: "soon" },
  [DecisionStatus.VERIFY_IN_STORE]: { bucket: "watch", kindLabel: "verify", extraCategory: "soon" },
  [DecisionStatus.WATCH]: { bucket: "watch", kindLabel: "watch" },
  [DecisionStatus.WATCH_RESTOCK]: { bucket: "watch", kindLabel: "watch" },
  [DecisionStatus.CLIENT_FIRST]: { bucket: "client", kindLabel: "client" },
};

const CATEGORY_MAP: Record<string, RadarCategory> = {
  gaming: "tech",
  technology: "tech",
  tech: "tech",
  watches: "watches",
  sneakers: "sneakers",
  cars: "cars",
  automobiles: "cars",
  lego: "lego",
  collectibles: "collectibles",
  vintage: "vintage",
  luxury: "luxury",
  jewelry: "luxury",
  "chrome-hearts": "luxury",
  fragrance: "fragrance",
};

const MIAMI_DADE_TAX_RATE = 0.07;
const MARKETPLACE_FEE_RATE = 0.13;
const OUTBOUND_SHIPPING_ESTIMATE = 20;

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function percentile(values: number[], ratio: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * ratio)))];
}

function saleForecast(salePrices: number[], askPrices: number[], liquidity: Signal["liquidity"]) {
  const days = liquidity === "hot" ? [3, 10] : liquidity === "active" ? [7, 21] : liquidity === "thin" ? [21, 60] : [null, null];
  if (salePrices.length >= 3) return {
    low: percentile(salePrices, 0.25), high: percentile(salePrices, 0.75),
    daysMin: days[0], daysMax: days[1], confidence: "high" as const, basis: "completed-sales" as const,
  };
  if (salePrices.length > 0) return {
    low: Math.min(...salePrices), high: Math.max(...salePrices),
    daysMin: days[0], daysMax: days[1], confidence: "medium" as const, basis: "completed-sales" as const,
  };
  if (askPrices.length >= 3) return {
    // Asking prices are not sales. The discount makes this a conservative planning range,
    // never a substitute for completed-sale evidence in BUY NOW decisions.
    low: Math.min(...askPrices) * 0.8, high: (median(askPrices) ?? Math.min(...askPrices)) * 0.9,
    daysMin: null, daysMax: null, confidence: "low" as const, basis: "ask-adjusted" as const,
  };
  return { low: null, high: null, daysMin: null, daysMax: null, confidence: "none" as const, basis: "none" as const };
}

function liquidityFor(sales: { observedAt: Date }[]): Signal["liquidity"] {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = sales.filter((sale) => sale.observedAt.getTime() >= cutoff).length;
  if (recent >= 10) return "hot";
  if (recent >= 3) return "active";
  if (sales.length > 0) return "thin";
  return "unverified";
}


function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c, i: number, str: string) => (i > 0 && /['\u2019]/.test(str[i - 1]) ? c : c.toUpperCase()));
}

function proxyImageUrl(url?: string | null): string | undefined {
  // Browsers can render the original CDN image with a no-referrer policy.
  // Keeping the original URL avoids turning every card into a blank tile when
  // a publisher refuses server-to-server proxy requests.
  return url ?? undefined;
}

/**
 * The generic RSS adapter (editorial blogs like PlayStation Blog / Xbox
 * Wire) has no product-identification step at all: identify() just copies
 * the article headline into `model` (see collectors/genericAdapter.ts).
 * That headline still goes through the same pipeline as a real product and
 * can end up with a WATCH decision, which then shows up on /now looking
 * like an actionable product card even though it's just news.
 *
 * A row is a genuinely tracked product only if at least ONE independent
 * piece of real-world verification exists for it: a confirmed identifier
 * (SKU/reference), a confirmed seller of record, a confirmed price, or an
 * officially confirmed release event. Pure RSS guesses have none of these —
 * the raw article itself is still shown correctly on /news.
 */
function isTrackedProduct(pv: {
  identifiers: { kind: string; value: string }[];
  releaseEvents: { id: string }[];
}, check: { sellerOfRecord: string | null; priceUsd: number | null } | undefined): boolean {
  return (
    pv.identifiers.length > 0 ||
    Boolean(check?.sellerOfRecord) ||
    check?.priceUsd != null ||
    pv.releaseEvents.length > 0
  );
}

function pickIdentifier(
  identifiers: { kind: string; value: string }[],
  match: (kindLower: string) => boolean
): string | null {
  return identifiers.find((i) => match(i.kind.toLowerCase()))?.value ?? null;
}

const MISSING_LABEL: Record<string, { ru: string; en: string }> = {
  price: { ru: "цена", en: "price" },
  photo: { ru: "фото", en: "photo" },
  link: { ru: "ссылка на магазин", en: "store link" },
  cta: { ru: "подтверждённая кнопка покупки", en: "confirmed buy button" }, fresh_check: { ru: "свежая проверка наличия", en: "fresh availability check" },
};

function buildWhy(
  bucket: SignalStatus,
  downgraded: boolean,
  missing: string[],
  store: string | null,
  confidence: number
): { ru: string; en: string } {
  if (downgraded) {
    const ru = missing.map((m) => MISSING_LABEL[m]?.ru ?? m).join(", ");
    const en = missing.map((m) => MISSING_LABEL[m]?.en ?? m).join(", ");
    return {
      ru: `Не хватает подтверждённых данных (${ru}) — сигнал переведён в режим наблюдения, чтобы не вводить в заблуждение.`,
      en: `Missing confirmed data (${en}) — shown as Watch instead of an action so it doesn't mislead you.`,
    };
  }
  const at = { ru: store ? ` у ${store}` : "", en: store ? ` at ${store}` : "" };
  switch (bucket) {
    case "buy":
      return {
        ru: `Товар подтверждён в наличии${at.ru}, цена и ссылка на оформление проверены.`,
        en: `Confirmed in stock${at.en} — price and checkout link verified.`,
      };
    case "apply":
      return {
        ru: `Заявка/лист ожидания открыты${at.ru} — можно податься прямо сейчас.`,
        en: `Application/waitlist is open${at.en} — you can apply right now.`,
      };
    case "prepare":
      return {
        ru: "Дата подтверждена официально, продажи ещё не начались — есть время подготовиться.",
        en: "Date is officially confirmed, sales haven't started yet — time to prepare.",
      };
    case "client":
      return {
        ru: "Высокая стоимость или риск по этому товару — сначала нужен подтверждённый клиент.",
        en: "High value or risk on this item — a confirmed client is needed before acting.",
      };
    case "watch":
    default:
      return {
        ru: `Пока недостаточно подтверждённых данных для действия (уверенность ${confidence}%) — сигнал в режиме наблюдения.`,
        en: `Not enough confirmed data yet to act (confidence ${confidence}%) — this signal is in watch mode.`,
      };
  }
}

function buildFactors(downgraded: boolean, missing: string[], confidence: number): { ru: string[]; en: string[] } {
  if (downgraded) {
    return {
      ru: [`Нет данных: ${missing.map((m) => MISSING_LABEL[m]?.ru ?? m).join(", ")}`],
      en: [`Missing: ${missing.map((m) => MISSING_LABEL[m]?.en ?? m).join(", ")}`],
    };
  }
  return { ru: [`Уверенность ${confidence}%`], en: [`Confidence ${confidence}%`] };
}

/**
 * ET calendar day key (YYYY-MM-DD). A release counts as "upcoming" through
 * the end of its ET launch day, so a drop that went live this morning stays
 * visible for the rest of the day instead of vanishing at launch minute.
 */
function etDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export async function getRealFeed(): Promise<FeedPayload> {
  // The hourly collector (app/api/cron/collect) owns the source registry and
  // the verified fixtures. The page render path stays read-only: no network
  // calls and no writes, so a slow retailer can never break the feed.
  const statuses = Object.keys(STATUS_MAP);

  let decisions = await prisma.decision.findMany({
    where: { status: { in: statuses } },
    orderBy: { createdAt: "desc" },
    take: 120,
    include: {
      productVariant: {
        include: {
          product: true,
          identifiers: true,
          releaseEvents: { orderBy: { startAtUtc: "desc" }, take: 1 },
          availabilityChecks: { orderBy: { checkedAt: "desc" }, take: 1 },
          marketSales: { orderBy: { observedAt: "desc" }, take: 30 },
          marketAsks: { orderBy: { observedAt: "desc" }, take: 20 },
        },
      },
    },
  });

  // Release decisions (PREPARE for a confirmed future drop) are created once
  // and sink below the 120 newest as hourly scans accumulate. A variant with
  // an upcoming release event must stay in the feed even when its decision
  // is older than the window: fetch the latest decision per such variant and
  // merge it in if not already present.
  const upcomingReleaseVariantIds = (
    await prisma.productVariant.findMany({
      where: { releaseEvents: { some: { startAtUtc: { gte: new Date() } } } },
      select: { id: true },
    })
  ).map((v) => v.id);
  const seenDecisionVariantIds = new Set(decisions.map((d) => d.productVariantId));
  const missingReleaseVariantIds = upcomingReleaseVariantIds.filter(
    (id) => !seenDecisionVariantIds.has(id),
  );
  if (missingReleaseVariantIds.length > 0) {
    const backfill = await prisma.decision.findMany({
      where: { productVariantId: { in: missingReleaseVariantIds }, status: { in: statuses } },
      orderBy: { createdAt: "desc" },
      include: {
        productVariant: {
          include: {
            product: true,
            identifiers: true,
            releaseEvents: { orderBy: { startAtUtc: "desc" }, take: 1 },
            availabilityChecks: { orderBy: { checkedAt: "desc" }, take: 1 },
            marketSales: { orderBy: { observedAt: "desc" }, take: 30 },
            marketAsks: { orderBy: { observedAt: "desc" }, take: 20 },
          },
        },
      },
    });
    const seenBackfill = new Set<string>();
    const latestPerVariant = backfill.filter((d) => {
      if (seenBackfill.has(d.productVariantId)) return false;
      seenBackfill.add(d.productVariantId);
      return true;
    });
    decisions = [...decisions, ...latestPerVariant];
  }

  // A priced availability check can sit on a sibling or duplicate product
  // row — the same product ingested twice with different brand/model casing,
  // or a base product whose shade lives in the variant label while the card's
  // product row carries the shade inside its model name. The decision's own
  // variant may then have no priced latest check even though a priced check
  // for the product exists. The brand + model dedupe below keeps one card
  // per product, so resolve the newest priced check per product group as a
  // fallback for the card price only. The variant's own latest check still
  // drives seller, stock, CTA and freshness, and which check counts as
  // "latest" for the rest of the logic is unchanged.
  const decisionBrands = [...new Set(decisions.map((d) => d.productVariant.product.brand))];
  const pricedProducts = decisionBrands.length
    ? await prisma.product.findMany({
        where: {
          OR: decisionBrands.map((b) => ({ brand: { equals: b, mode: "insensitive" as const } })),
          variants: { some: { availabilityChecks: { some: { priceUsd: { not: null } } } } },
        },
        include: {
          variants: {
            include: {
              availabilityChecks: {
                where: { priceUsd: { not: null } },
                orderBy: { checkedAt: "desc" },
                take: 1,
              },
            },
          },
        },
      })
    : [];
  const pricedCheckByProductKey = new Map<string, { priceUsd: number; checkedAt: Date }>();
  for (const p of pricedProducts) {
    const baseKey = `${p.brand}::${p.normalizedModel}`.toLowerCase();
    for (const v of p.variants) {
      const c = v.availabilityChecks[0];
      if (!c || c.priceUsd == null) continue;
      const keys = [baseKey];
      if (v.variantLabel && v.variantLabel !== "default") {
        keys.push(`${p.brand}::${p.normalizedModel} ${v.variantLabel}`.toLowerCase());
      }
      for (const key of keys) {
        const current = pricedCheckByProductKey.get(key);
        if (!current || c.checkedAt > current.checkedAt) {
          pricedCheckByProductKey.set(key, { priceUsd: c.priceUsd, checkedAt: c.checkedAt });
        }
      }
    }
  }

  const seenVariants = new Set<string>();
  // Guard against duplicate product rows (same brand + model ingested as two
  // variants): the feed shows one card per product, newest first. The pipeline
  // dedupe is the real fix; this keeps the render honest meanwhile.
  const seenSignalProducts = new Set<string>();
  // Card assets (images, verified store links) are materialized by the
  // collector cron into FeedCard rows — the render path only reads them.
  // Variants without a row yet degrade gracefully via the honesty gate.
  const cardByVariantId = await readFeedCards([...new Set(decisions.map((d) => d.productVariantId))]);
  const signals: Signal[] = decisions
    .filter((d) => STATUS_MAP[d.status])
    // Женская одежда (платья/юбки/туфли на каблуке) — оффтопик для радара:
    // такие товары не показываем в /now. Узкое правило, общее для обоих
    // слоёв: ./womenswearExclusion.ts. Вердикты движка решений не меняются —
    // это только слой отображения фида.
    .filter((d) => !isWomenswearTitle(`${d.productVariant.product.brand} ${d.productVariant.product.normalizedModel}`))
    .filter((d) => {
      if (seenVariants.has(d.productVariantId)) return false;
      seenVariants.add(d.productVariantId);
      return true;
    })
    .filter((d) => {
      const key = `${d.productVariant.product.brand}::${d.productVariant.product.normalizedModel}`.toLowerCase();
      if (seenSignalProducts.has(key)) return false;
      seenSignalProducts.add(key);
      return true;
    })
    .filter((d) => isTrackedProduct(d.productVariant, d.productVariant.availabilityChecks[0]))
    .map((d) => {
      const map = STATUS_MAP[d.status];
      const pv = d.productVariant;
      const product = pv.product;
      const release = pv.releaseEvents[0];
      const check = pv.availabilityChecks[0];
      const sales = pv.marketSales;
      const asks = pv.marketAsks;

      const categories: RadarCategory[] = ["now"];
      if (map.extraCategory) categories.push(map.extraCategory);
      const mappedCat = CATEGORY_MAP[product.category];
      if (mappedCat) categories.push(mappedCat);

      const brand = product.brand;
      const model = titleCase(product.normalizedModel);

      // Acquisition cost includes the known Miami-Dade 7% sales tax. Marketplace
      // fees and outbound shipping are applied only on the exit side below.
      const retail = check?.priceUsd ?? pricedCheckByProductKey.get(`${product.brand}::${product.normalizedModel}`.toLowerCase())?.priceUsd ?? null;
      const cost = retail === null ? null : retail * (1 + MIAMI_DADE_TAX_RATE);
      const ctaConfirmed = check?.ctaState === "enabled";
      // The collector cron resolves the product image and verifies the
      // store link in the background (lib/radar/feedCards.ts). No live
      // network calls happen here; until a row exists the honesty gate
      // below degrades the card to WATCH instead of an unverified action.
      const card = cardByVariantId.get(d.productVariantId) ?? null;
      const primaryUrl = card?.linkLive ? card.primaryUrl : null;
      const salePrices = sales.map((sale) => sale.priceMinor / 100);
      const askPrices = asks.map((ask) => ask.priceMinor / 100);
      const completedMedian = median(salePrices);
      const expectedResale = completedMedian;
      const liquidity = liquidityFor(sales);
      const forecast = saleForecast(salePrices, askPrices, liquidity);
      const minExit20 = cost === null
        ? null
        : (cost * 1.2 + OUTBOUND_SHIPPING_ESTIMATE) / (1 - MARKETPLACE_FEE_RATE);

      const sku = pickIdentifier(pv.identifiers, (k) => k.includes("sku")) ?? "—";
      const reference =
        pickIdentifier(pv.identifiers, (k) => /ref|upc|mpn|model/.test(k)) ?? "—";

      // Honesty gate: an actionable (buy/apply) card without a confirmed price,
      // photo, working store link or (for "buy") a confirmed active CTA is not
      // a finished, trustworthy card — show it as WATCH instead of pretending
      // it's ready to act on.
      let bucket = map.bucket;
      let kindLabel = map.kindLabel;
      const missing: string[] = [];
      if (bucket === "buy" || bucket === "apply") {
        if (retail === null) missing.push("price");
        if (!card?.imageUrl) missing.push("photo");
        if (!primaryUrl) missing.push("link");
        if (bucket === "buy" && !ctaConfirmed) missing.push("cta"); /* A buy/apply action is only as good as its last verification: a weeks-old stock check is not a live deal. Without a fresh check the card honestly drops to watch instead of posing as a current BUY NOW. */ const checkAgeMs = check?.checkedAt ? Date.now() - new Date(check.checkedAt).getTime() : Number.POSITIVE_INFINITY; if (checkAgeMs > 48 * 3600 * 1000) missing.push("fresh_check");

      }
      const downgraded = missing.length > 0;
      if (downgraded) {
        bucket = "watch";
        kindLabel = "watch";
      }

      const why = buildWhy(bucket, downgraded, missing, check?.sellerOfRecord ?? null, d.evidenceConfidence);
      const factors = buildFactors(downgraded, missing, d.evidenceConfidence);

      return {
        id: d.id, evidenceConfidence: d.evidenceConfidence,
        status: bucket, kindLabel,
        categories,
        brand,
        model,
        reference,
        sku,
        imageUrl: proxyImageUrl(card?.imageUrl),
        imageHint: `${brand} ${model}`,
        imageSourceUrl: card?.imageSourceUrl ?? undefined,
        imageProvenance: (card?.imageProvenance as Signal["imageProvenance"]) ?? undefined,
        retail,
        cost,
        expectedResale,
        completedLow: salePrices.length ? Math.min(...salePrices) : null,
        completedMedian,
        completedHigh: salePrices.length ? Math.max(...salePrices) : null,
        completedSalesCount: salePrices.length,
        askFloor: askPrices.length ? Math.min(...askPrices) : null,
        forecastLow: forecast.low,
        forecastHigh: forecast.high,
        forecastDaysMin: forecast.daysMin,
        forecastDaysMax: forecast.daysMax,
        forecastConfidence: forecast.confidence,
        forecastBasis: forecast.basis,
        minExit20,
        marketplaceFeePct: MARKETPLACE_FEE_RATE * 100,
        shippingEstimate: OUTBOUND_SHIPPING_ESTIMATE,
        taxRatePct: MIAMI_DADE_TAX_RATE * 100,
        liquidity,
        store: check?.sellerOfRecord ?? "—",
        stock: check?.visibleUiStatus ?? check?.ctaState ?? "—",
        primaryUrl,
        checkedAt: (card?.checkedAt ?? check?.checkedAt ?? d.createdAt).toISOString(),
        launchAt: release?.startAtUtc?.toISOString() ?? null,
        ctaConfirmed,
        why: why.ru,
        whyEn: why.en,
        factors: factors.ru,
        factorsEn: factors.en,
      } satisfies Signal;
    });

  const sourceRows = await prisma.source.findMany({
    orderBy: { lastCheckedAt: "desc" },
    take: 500,
  });

  const sources: SourceHealth[] = sourceRows.map((s) => {
    const state: SourceHealth["state"] =
      s.sourceType === "MANUAL" || s.adapterStatus === "manual" || s.adapterStatus === "disabled"
        ? "manual"
        : s.adapterStatus === "active" ? "ok" : "down";
    const detail = s.lastCheckedAt
      ? `${Math.max(0, Math.round((Date.now() - s.lastCheckedAt.getTime()) / 60000))} мин`
      : "—";
    return { name: s.name, category: s.category, state, detail };
  });

  const recentDecisions = await prisma.decision.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { productVariant: { include: { product: true } } },
  });

  const logs = recentDecisions.map((d) => {
    const t = d.createdAt.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const brand = d.productVariant.product.brand;
    const model = titleCase(d.productVariant.product.normalizedModel);
    return `${t}  ${d.status} · ${brand} ${model} · confidence ${d.evidenceConfidence}%`;
  });

  const scannedAtSource = sourceRows.find((s) => s.lastCheckedAt)?.lastCheckedAt;

  const rawNewsSignals = await prisma.signal.findMany({
    where: { productVariantId: null },
    orderBy: { observedAt: "desc" },
    take: 300,
    include: { source: true },
  });
  const PRODUCT_NEWS = /\b(release|drop|launch|collab|limited|exclusive|restock|pre-?order|auction|sold|resale|record|vintage|sneaker|watch|jordan|nike|adidas|chrome hearts|rolex|tudor|patek|cartier|omega|apple|iphone|playstation|xbox|nvidia|radeon|gpu|camera|leica|canon|nikon|fujifilm|dji|porsche|ferrari|lamborghini|electric|ev|vehicle|car|lego|brick|collectible|trading card|memorabilia|fragrance|perfume|jewelry|handbag|archive|clearance|deal|collection|capsule|new arrivals?)\b/i;
  const ENTERTAINMENT_ONLY = /\b(anime|netflix|season\s+\d|episode|trailer|film|movie|music video)\b/i;
  const COMMERCE_CONTEXT = /\b(merch|collectible|figure|shoe|sneaker|watch|jewelry|fashion|capsule|collab|limited|drop|auction|sold|resale)\b/i;
  const COMMERCE_CATEGORIES = new Set(["sneakers", "streetwear", "watches", "cars", "lego", "collectibles", "vintage", "luxury", "fragrance", "gpu", "cameras", "clearance", "chrome-hearts", "jewelry", "tech", "technology", "gaming"]);
  const seenNews = new Set<string>();
  const perSource = new Map<string, number>();
  const perCategory = new Map<string, number>();
  // Product-JSON signals for a product that is already shown as a product
  // card in the feed (the signals list above, e.g. in Watching) must not be
  // duplicated as news rows. Match on the normalized product title, with
  // and without the vendor/brand prefix on either side.
  const feedProductKeys = new Set<string>();
  for (const s of signals) {
    feedProductKeys.add(normalizeProductText(`${s.brand} ${s.model}`));
    feedProductKeys.add(normalizeProductText(s.model));
  }
  const isFeedProductJson = (rawText: string | null | undefined): boolean => {
    const product = extractJsonProduct(rawText);
    if (!product || !product.title) return false;
    const keys = [
      normalizeProductText(product.title),
      normalizeProductText(`${product.vendor} ${product.title}`),
    ];
    return keys.some((key) => key && feedProductKeys.has(key));
  };
  const newsSignals = rawNewsSignals.filter((signal) => {
    if (isFeedProductJson(signal.rawText)) return false;
    const headline = signalHeadline(signal.rawText);
    if (!PRODUCT_NEWS.test(headline) && !COMMERCE_CATEGORIES.has(signal.source.category)) return false;
    if (ENTERTAINMENT_ONLY.test(headline) && !COMMERCE_CONTEXT.test(headline)) return false;
    const key = signal.url?.trim().toLowerCase() || headline.trim().toLowerCase().replace(/\s+/g, " ");
    if (!key || seenNews.has(key)) return false;
    const sourceCount = perSource.get(signal.sourceId) ?? 0;
    const categoryCount = perCategory.get(signal.source.category) ?? 0;
    if (sourceCount >= 4 || categoryCount >= 8) return false;
    seenNews.add(key);
    perSource.set(signal.sourceId, sourceCount + 1);
    perCategory.set(signal.source.category, categoryCount + 1);
    return true;
  }).slice(0, 36);

  // News images were already extracted from each RSS item at ingest time by
  // the collector cron and embedded in rawText as [rr:image=...]. Re-fetching
  // every source feed live on each render was pure waste; the render path is
  // a pure database read and never fires per-card page fetches.

  const releaseVariantRows = await prisma.productVariant.findMany({
    where: {
      decisions: { none: {} },
      evidence: { some: { level: { in: ["E2_OFFICIAL", "E3_ACTIONABLE", "E4_CART_VERIFIED"] } } },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
    include: {
      product: true,
      releaseEvents: { orderBy: { startAtUtc: "desc" }, take: 1 },
      evidence: { orderBy: { observedAt: "desc" }, take: 1 },
    },
  });

  // Guard against duplicate product rows (same brand + model ingested twice):
  // the feed shows one card per product, newest first. The pipeline dedupe is
  // the real fix; this keeps the render honest meanwhile.
  const seenProducts = new Set<string>();
  const releaseVariants = releaseVariantRows.filter((v) => {
    const key = `${v.product.brand}::${v.product.normalizedModel}`.toLowerCase();
    if (seenProducts.has(key)) return false;
    seenProducts.add(key);
    // Женская одежда — оффтопик: то же узкое правило, что и для сигналов.
    if (isWomenswearTitle(`${v.product.brand} ${v.product.normalizedModel}`)) return false;
    return true;
  });

  const upcomingReleases = releaseVariants.filter((v) => {
    const launchAt = v.releaseEvents[0]?.startAtUtc;
    return launchAt && etDayKey(launchAt.toISOString()) >= etDayKey(new Date().toISOString());
  }).length;

  const BUCKET_LABEL: Record<string, string> = { buy: "BUY NOW", apply: "APPLY NOW" };

  const signalNewsSource = signals.filter((s) => s.status === "buy" || s.status === "apply").slice(0, 10);

  const rawRecentAlerts = await prisma.alert.findMany({
    where: { channel: "browser", NOT: { dedupeKey: { endsWith: ":first_detection" } } },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      decision: {
        select: {
          productVariantId: true,
          productVariant: {
            select: {
              product: { select: { brand: true, normalizedModel: true } },
              availabilityChecks: { orderBy: { checkedAt: "desc" }, take: 1, select: { priceUsd: true } },
            },
          },
        },
      },
    },
  });

  // Алерты по женской одежде (платья/юбки/туфли на каблуке) — оффтопик:
  // убираем их из секции Urgent. Заголовок алерта хранится в payload.title.
  const recentAlerts = rawRecentAlerts.filter((a) => {
    try {
      const parsed = JSON.parse(a.payload) as { title?: string };
      return !isWomenswearTitle(parsed.title);
    } catch {
      return true;
    }
  });

  const alertCards = await readFeedCards([...new Set(recentAlerts.map((a) => a.decision.productVariantId))]);

  // Release-variant and news images come from the materialized FeedCard rows
  // (built by the collector cron); news signals additionally carry their
  // RSS-embedded image. No live feed re-fetching, no per-signal HEAD checks:
  // these are editorial links, not money links, and were ingested minutes ago.
  const releaseCards = await readFeedCards(releaseVariants.map((v) => v.id));

  // Pure database read: a news signal renders its ingest-time embedded image
  // or no photo at all — never a live page fetch per card on every render.
  const newsSignalImages = newsSignals.map((signal) => {
    const embeddedImage = embeddedSignalImage(signal.rawText);
    if (embeddedImage && signal.url) return { url: embeddedImage, sourceUrl: signal.url, provenance: "official-page" as const };
    return null;
  });

  // Completed sales live in the MarketSale table, but nothing turned them
  // into feed items, so the Sold section only ever showed keyword-matched
  // news stories. Build one MARKET news item per recent sale row, newest
  // first: headline from the product name, the sold price in priceUsd and
  // the sale date in observedAt — the fields news cards already render.
  // Only real rows are used: an empty table adds nothing.
  const recentSales = await prisma.marketSale.findMany({
    orderBy: { observedAt: "desc" },
    take: 10,
    include: {
      productVariant: {
        include: {
          product: true,
        },
      },
    },
  });
  const saleCards = await readFeedCards([...new Set(recentSales.map((s) => s.productVariantId))]);
  const marketSaleItems: NewsItem[] = recentSales
    // Женская одежда — оффтопик: то же узкое правило, что и для сигналов.
    .filter((sale) => !isWomenswearTitle(`${sale.productVariant.product.brand} ${sale.productVariant.product.normalizedModel}`))
    .map((sale) => {
      const pv = sale.productVariant;
      const product = pv.product;
      const card = saleCards.get(sale.productVariantId);
      return {
        id: "sale:" + sale.id,
        kind: "MARKET" as const,
        headline: product.brand + " " + titleCase(product.normalizedModel),
        brand: product.brand,
        model: titleCase(product.normalizedModel),
        source: sale.platform,
        retailer: sale.platform,
        category: product.category,
        priceUsd: sale.priceMinor / 100,
        sourceUrl: card?.linkLive ? card.primaryUrl : null,
        imageUrl: proxyImageUrl(card?.imageUrl),
        imageSourceUrl: card?.imageSourceUrl ?? undefined,
        observedAt: sale.observedAt.toISOString(),
        launchAt: null,
      };
    });

  const chronologicalNews: NewsItem[] = [
    ...releaseVariants.map((v) => {
      const card = releaseCards.get(v.id);
      return {
        id: "release:" + v.id,
        kind: "RELEASE" as const,
        headline: v.product.brand + " " + titleCase(v.product.normalizedModel),
        brand: v.product.brand,
        model: titleCase(v.product.normalizedModel),
        source: "confirmed release",
        category: v.product.category,
        sourceUrl: card?.linkLive ? card.primaryUrl : null,
        imageUrl: proxyImageUrl(card?.imageUrl),
        imageSourceUrl: card?.imageSourceUrl ?? undefined,
        observedAt: v.createdAt.toISOString(),
        launchAt: v.releaseEvents[0]?.startAtUtc?.toISOString() ?? null,
        priceUsd: (() => {
          const match = VERIFIED_RELEASES.find((r) =>
            r.brand.toLowerCase() === v.product.brand.toLowerCase() &&
            r.model.toLowerCase() === v.product.normalizedModel.toLowerCase()
          );
          return match?.retailUsd ?? null;
        })(),
        retailer: (() => {
          const match = VERIFIED_RELEASES.find((r) =>
            r.brand.toLowerCase() === v.product.brand.toLowerCase() &&
            r.model.toLowerCase() === v.product.normalizedModel.toLowerCase()
          );
          return match?.retailer ?? null;
        })(),
      };
    }),
    ...signalNewsSource.map((s) => ({
      id: "signal:" + s.id,
      kind: "SIGNAL" as const,
      headline: s.brand + " " + s.model + " — " + (BUCKET_LABEL[s.status] ?? s.status.toUpperCase()),
      brand: s.brand,
      model: s.model,
      source: s.store,
      category: s.categories.find((category) => !["now", "soon"].includes(category)),
      sourceUrl: s.primaryUrl ?? null,
      imageUrl: s.imageUrl,
      imageSourceUrl: s.imageSourceUrl,
      observedAt: s.checkedAt,
      launchAt: s.launchAt,
    })),
    ...recentAlerts.map((a) => {
      let headline = "Обновление по сигналу";
      let payloadUrl: string | null = null;
      try {
        const parsed = JSON.parse(a.payload) as { title?: string; url?: string };
        if (parsed.title) headline = parsed.title;
        if (parsed.url) payloadUrl = parsed.url;
      } catch {
        /* keep honest fallback text */
      }
      const card = alertCards.get(a.decision.productVariantId);
      // Alert rows resolve their price exactly like the signal cards above:
      // the decision variant's own latest check first, then the product-group
      // priced-check fallback. Without this the board's Top opportunities
      // rendered alert rows price-less even when the system knows the price.
      const alertProduct = a.decision.productVariant?.product ?? null;
      const alertCheck = a.decision.productVariant?.availabilityChecks[0] ?? null;
      const alertRetail = alertCheck?.priceUsd
        ?? (alertProduct ? pricedCheckByProductKey.get(`${alertProduct.brand}::${alertProduct.normalizedModel}`.toLowerCase())?.priceUsd ?? null : null);
      return {
        id: "alert:" + a.id,
        decisionId: a.decisionId,
        kind: "ALERT" as const,
        headline,
        source: "Alertyy",
        category: "alerts",
        sourceUrl: card?.linkLive ? card.primaryUrl : payloadUrl,
        imageUrl: proxyImageUrl(card?.imageUrl),
        imageSourceUrl: card?.imageSourceUrl ?? undefined,
        priceUsd: alertRetail,
        observedAt: a.createdAt.toISOString(),
        launchAt: null,
      };
    }),
    ...newsSignals.map((s, i) => ({
      id: "news:" + s.id,
      kind: (/\b(auction|sold|sale|resale|record|profit|flipped|million|million-dollar|hammer price)\b/i.test(s.rawText ?? "") ? "MARKET" : "NEWS") as NewsItem["kind"],
      headline: readableHeadline(s.rawText, s.url, s.source.name),
      source: s.source.name,
      category: s.source.category,
      sourceUrl: s.url ?? null,
      imageUrl: proxyImageUrl(newsSignalImages[i]?.url),
      imageSourceUrl: newsSignalImages[i]?.sourceUrl,
      observedAt: s.observedAt.toISOString(),
      launchAt: null,
    })),
    ...marketSaleItems,
  ].sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());

  // Keep exceptional completed-sale stories visible instead of letting a single
  // high-volume release feed push them off the first screen.
  const marketStories = chronologicalNews.filter((item) => item.kind === "MARKET");
  const regularNews = chronologicalNews.filter((item) => item.kind !== "MARKET");
  const newsItems: NewsItem[] = [];
  let storyIndex = 0;
  for (const item of regularNews) {
    newsItems.push(item);
    if (newsItems.length % 3 === 0 && marketStories[storyIndex]) newsItems.push(marketStories[storyIndex++]);
  }
  newsItems.push(...marketStories.slice(storyIndex));

  return {
    signals,
    newsItems,
    sources,
    logs,
    scannedAt: (scannedAtSource ?? new Date()).toISOString(),
    upcomingReleases,
  };
}
