import { prisma } from "@/lib/prisma";
import { createFirstDetectionAlert } from "@/lib/notifications/alerts";

/**
 * Official releases verified by the desk. Chat reminders and the product feed
 * must point at the same product/release record. A listing is never treated as
 * purchasable merely because its release time has arrived.
 */
export const VERIFIED_RELEASES = [
  {
    brand: "Nike",
    model: "Kobe 3 Protro Black and White",
    sku: "IQ5340-001",
    category: "sneakers",
    retailer: "Nike SNKRS",
    url: "https://www.nike.com/launch/t/kobe-3-protro-black-and-white",
    retailUsd: 210,
    startsAtUtc: "2026-09-26T18:00:00.000Z", // 2:00 PM EDT, Miami
    sourceTimezone: "America/New_York",
    sourceNote: "Nike SNKRS official product page: $210, available September 26 at 2:00 PM, SKU IQ5340-001.",
  },

  {    brand: "Sony",    model: "DualSense Wireless Controller LISA Limited Edition",    sku: null,    category: "gaming",    retailer: "PlayStation",    url: "https://blog.playstation.com/2026/09/21/lisa-x-playstation-arrives-this-october-first-look-at-the-dualsense-wireless-controller-lisa-limited-edition-and-all-new-merchandise/",    retailUsd: 84.99,    startsAtUtc: "2026-10-02T14:00:00.000Z", /* 10:00 AM ET — preorder start */    sourceTimezone: "America/New_York",    sourceNote: "PlayStation Blog (official): $84.99, highly limited quantities, pre-orders begin October 2 at 10am ET, launches October 30.",  }, { brand: "PUMA", model: "Salehe Bembury Hali 1 Pace", sku: "314239-01", category: "sneakers", retailer: "PUMA", url: "https://us.puma.com/us/en/pd/puma-x-salehe-bembury-hali-1-pace-basketball-shoes/314239", imageUrl: "https://images.puma.com/image/upload/f_auto,q_auto,b_rgb:fafafa,w_600,h_600/global/314239/01/sv01/fnd/PNA/fmt/png/PUMA-x-SALEHE-BEMBURY-Hali-1-Pace-Basketball-Shoes", retailUsd: 130, startsAtUtc: "2026-10-23T04:00:00.000Z", sourceTimezone: "UTC", sourceNote: "PUMA official product page: available to order 10/23 at 4 AM UTC, $130, style 314239-01.", },
  {
    brand: "LEGO",
    model: "Sagrada Família",
    sku: "21065",
    category: "lego",
    retailer: "LEGO.com",
    url: "https://www.lego.com/en-us/product/sagrada-familia-21065",
    imageUrl: "https://www.lego.com/cdn/cs/set/assets/blt07f2bb3c9389f695/blt7fc2e495b14acd1c-21065_Prod_en-gb.png?fit=bounds&format=jpg&quality=80&width=1500&height=1500&dpr=1",
    retailUsd: 799.99,
    startsAtUtc: "2026-11-01T05:00:00.000Z",
    sourceTimezone: "America/New_York",
    sourceNote: "lego.com Coming Soon page: 12,060 pieces, LEGO exclusive, launches November 1.",
  },
  {
    brand: "LEGO",
    model: "Cozy Plants",
    sku: "10371",
    category: "lego",
    retailer: "LEGO.com",
    url: "https://www.lego.com/en-us/product/cozy-plants-10371",
    imageUrl: "https://www.lego.com/cdn/cs/set/assets/blt253c1cfce17d3a48/10371_Prod.png?fit=bounds&format=jpg&quality=80&width=1500&height=1500&dpr=1",
    retailUsd: 22.99,
    startsAtUtc: "2026-11-01T05:00:00.000Z",
    sourceTimezone: "America/New_York",
    sourceNote: "lego.com Coming Soon page: 248 pieces, launches November 1.",
  },
  {
    brand: "LEGO",
    model: "Dragon Ball Shenron & Goku",
    sku: "11390",
    category: "lego",
    retailer: "LEGO.com",
    url: "https://www.lego.com/en-us/product/dragon-ball-shenron-goku-11390",
    imageUrl: "https://www.lego.com/cdn/cs/set/assets/bltd7e602957cfcae53/11390_Prod.png?fit=bounds&format=jpg&quality=80&width=1500&height=1500&dpr=1",
    retailUsd: 179.99,
    startsAtUtc: "2026-11-04T05:00:00.000Z",
    sourceTimezone: "America/New_York",
    sourceNote: "lego.com Coming Soon page: 1,764 pieces, LEGO exclusive, launches November 4 (Insiders early access Nov 1).",
  },
  {
    brand: "Tendence",
    model: "Final Fantasy X 25th Anniversary Tidus",
    sku: "TY146110",
    category: "watches",
    retailer: "Tendence",
    url: "https://essential-japan.com/news/square-enix-reveals-new-final-fantasy-x-25th-anniversary-watch-collab-collection-inspired-by-tidus-and-yuna/",
    imageUrl: "https://cdn.essential-japan.com/wp-content/uploads/2026/10/Final-Fantasy-X-25th-Anniversary-Watch-Collab-3.webp",
    retailUsd: 438,
    startsAtUtc: "2026-11-20T01:00:00.000Z",
    sourceTimezone: "Asia/Tokyo",
    sourceNote: "Square Enix official announcement 2026-10-17: 200 pieces worldwide, ¥69,300.",
  },
  {
    brand: "Tendence",
    model: "Final Fantasy X 25th Anniversary Yuna",
    sku: "TY933010",
    category: "watches",
    retailer: "Tendence",
    url: "https://essential-japan.com/news/square-enix-reveals-new-final-fantasy-x-25th-anniversary-watch-collab-collection-inspired-by-tidus-and-yuna/",
    imageUrl: "https://cdn.essential-japan.com/wp-content/uploads/2026/10/Final-Fantasy-X-25th-Anniversary-Watch-Collab-8.webp",
    retailUsd: 341,
    startsAtUtc: "2026-11-20T01:00:00.000Z",
    sourceTimezone: "Asia/Tokyo",
    sourceNote: "Square Enix official announcement 2026-10-17: 200 pieces worldwide, ¥53,900.",
  },
  {
    brand: "Apple",
    model: "iPhone Duo",
    sku: null,
    category: "tech",
    retailer: "Apple",
    url: "https://www.apple.com/iphone-duo/",
    retailUsd: 1999,
    startsAtUtc: "2026-10-23T12:00:00.000Z", // 8:00 AM EDT, Apple Store open
    sourceTimezone: "America/New_York",
    sourceNote: "Первый складной iPhone от Apple: запуск — пятница, 23 октября 2026 (первые доставки и продажи в магазинах), цена от $1 999 за 256 ГБ (512 ГБ — $2 199, 1 ТБ — $2 599, 2 ТБ — $3 199), цвета Star White / Night Sky. Предзаказы открылись 16 октября и распроданы за минуты; оценки доставки сдвинулись на середину/конец ноября; сотрудники розницы предупредили, что в день запуска, вероятно, не будет устройств в свободной продаже; поставки ограничены производством шарнира. Проверено 21.10.2026 по MacRumors, 9to5Mac, Hypebeast; страница apple.com/iphone-duo подтверждает доступность с 23 октября.",
  },
  {
    brand: "Samsung × Google × Gentle Monster",
    model: "Intelligent Eyewear GGS001 01",
    sku: "GGS001 01",
    category: "tech",
    retailer: "Gentle Monster US",
    url: "https://www.gentlemonster.com/us/en/item/S11005572/ggs00101",
    retailUsd: 449,
    // The official sources publish the release date, but not an opening hour.
    startsAtUtc: "2026-12-10T05:00:00.000Z",
    sourceTimezone: "America/New_York",
    timePrecision: "date_only",
    postLaunchStatus: "CLIENT_FIRST",
    sourceNote: "Samsung and Google official announcements: first-generation Intelligent Eyewear with Gemini, engineered by Samsung and designed with Gentle Monster. U.S. general availability began December 10, 2026. Gentle Monster GGS001 01 retails for $449; the official page reports overwhelming demand and later shipment windows. Asking prices are not treated as completed sales, so buy only against a client until resale evidence exists.",
  },
] as const;

export async function syncVerifiedReleases(now = new Date()): Promise<void> {
  for (const release of VERIFIED_RELEASES) {
    const start = new Date(release.startsAtUtc);
    // A past release stays visible briefly for review, then the ordinary
    // collector/availability evidence takes over. Never retain PREPARE past launch.
    if (now.getTime() > start.getTime() + 7 * 24 * 60 * 60_000) continue;

    let source = await prisma.source.findFirst({ where: { name: release.retailer } });
    if (!source) {
      source = await prisma.source.create({ data: {
        name: release.retailer, sourceClass: "A_truth", url: release.url,
        parseVersion: "verified-release-1", sourceType: "MANUAL",
        category: release.category, trustLevel: 5,
      } });
    }

        let variant = release.sku      ? await prisma.productVariant.findFirst({          where: { identifiers: { some: { kind: "sku", value: release.sku } } },          include: { product: true },        })      : await prisma.productVariant.findFirst({          where: {            product: {              brand: release.brand,              normalizedModel: release.model.toLowerCase(),              category: release.category,            },          },          include: { product: true },        });

    if (!variant) {
      let product = await prisma.product.findFirst({
        where: { brand: release.brand, normalizedModel: release.model.toLowerCase(), category: release.category },
      });
      if (!product) product = await prisma.product.create({ data: {
        brand: release.brand, normalizedModel: release.model.toLowerCase(), category: release.category,
      } });
      variant = await prisma.productVariant.create({
        data: {
          productId: product.id,
          variantLabel: release.sku ?? release.model,
          ...(release.sku ? { identifiers: { create: { kind: "sku", value: release.sku } } } : {}),
        },
        include: { product: true },
      });
    }

    const event = await prisma.releaseEvent.findFirst({ where: { productVariantId: variant.id } });
    if (!event) await prisma.releaseEvent.create({ data: {
      productVariantId: variant.id, startAtUtc: start,
      sourceTimezone: release.sourceTimezone,
      timePrecision: "timePrecision" in release ? release.timePrecision : "exact",
    } });

    const evidence = await prisma.evidence.findFirst({
      where: { productVariantId: variant.id, parseVersion: "verified-release-1" },
    });
    if (!evidence) await prisma.evidence.create({ data: {
      productVariantId: variant.id, sourceId: source.id, url: release.url,
      level: "E2_OFFICIAL", rawSnapshotRef: release.sourceNote,
      parseVersion: "verified-release-1",
    } });

    const check = await prisma.availabilityCheck.findFirst({
      where: { productVariantId: variant.id, url: release.url },
    });
    if (!check) await prisma.availabilityCheck.create({ data: {
      productVariantId: variant.id, sourceId: source.id, url: release.url,
      sellerOfRecord: release.retailer, priceUsd: release.retailUsd, currency: "USD",
      visibleUiStatus: now < start ? "Scheduled — checkout unverified" : "On sale — stock and checkout require verification",
      ctaState: now < start ? "disabled" : "unknown",
      variantAvailable: null, shippingState: "unknown", pickupState: "unknown",
      cartState: "unknown", checkoutState: "unknown", zip: "33160", sessionRegion: "US-FL",
    } });
    if ("imageUrl" in release && release.imageUrl) {
      await prisma.feedCard.upsert({
        where: { productVariantId: variant.id },
        update: { imageUrl: release.imageUrl, primaryUrl: release.url, linkLive: true, imageProvenance: "verified-release" },
        create: { productVariantId: variant.id, imageUrl: release.imageUrl, imageSourceUrl: release.url, imageProvenance: "verified-release", primaryUrl: release.url, linkLive: true },
      });
    }
    const previous = await prisma.decision.findFirst({
      where: { productVariantId: variant.id }, orderBy: { createdAt: "desc" },
    });
    const desiredStatus = now < start
      ? "PREPARE"
      : "postLaunchStatus" in release
        ? release.postLaunchStatus
        : "WATCH";
    const mayReplace = !previous || (
      previous.status !== desiredStatus && (
        previous.ruleVersion === "verified-release-1" ||
        (now < start && ["WATCH", "VERIFY", "SKIP"].includes(previous.status))
      )
    );
    if (mayReplace) {
      const decision = await prisma.decision.create({ data: {
        productVariantId: variant.id, status: desiredStatus, ruleVersion: "verified-release-1",
        rationale: now < start
          ? `Официальный релиз подтверждён: ${release.sourceNote} Наличие и перепродажная маржа не подтверждены.`
          : `Время старта прошло. Наличие и checkout требуют новой проверки. ${release.sourceNote}`,
        blockedReasons: ["checkout_unverified", "completed_sales_unverified"],
        evidenceConfidence: 85,
      } });
      if (!previous && ["PREPARE", "CLIENT_FIRST"].includes(desiredStatus)) {
        await createFirstDetectionAlert({
          decisionId: decision.id, productVariantId: variant.id,
          brand: release.brand, model: release.model, sku: release.sku, status: desiredStatus,
          priceUsd: release.retailUsd, store: release.retailer, primaryUrl: release.url,
        });
      }
    }
  }
}
