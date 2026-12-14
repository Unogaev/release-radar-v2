import { getRealFeed } from "@/lib/radar/serverFeed";
import { derive } from "@/lib/radar/derive";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { EditorialHome } from "./EditorialHome";
import { computeTrends, type Trend } from "@/lib/radar/trends";
import { computeDrops, type Drop } from "@/lib/radar/drops";

export const revalidate = 60;

export default async function EditorialHomePage() {
  await requireUserId();
  const [payload, openCount, proof] = await Promise.all([
    getRealFeed(),
    prisma.clientRequest.count({ where: { status: "open" } }),
    prisma.clientRequest
      .findMany({
        where: { status: "fulfilled" },
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: { id: true, title: true, brand: true, model: true, updatedAt: true },
      })
      .then((rows) => rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))),
  ]);
  // Trends must never take the home page down: on any error, show none.
  let trends: Trend[] = [];
  try {
    trends = (await computeTrends(prisma as any, { days: 7, minSources: 2, limit: 8 })).trends;
  } catch (error) {
    console.error("trends failed", error);
  }
  let drops: { upcoming: Drop[]; expected: Drop[] } = { upcoming: [], expected: [] };
  try {
    const d = await computeDrops(prisma as any, { days: 21, limit: 10 });
    drops = { upcoming: d.upcoming, expected: d.expected };
  } catch (error) {
    console.error("drops failed", error);
  }
  const withMedia = payload.signals.filter((s) => s.imageUrl && s.primaryUrl);
  const signals = withMedia.slice(0, 3).map(derive);
  const tickerSignals = payload.signals.slice(0, 10).map(derive);
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });
  return (
    <EditorialHome
      signals={signals}
      tickerSignals={tickerSignals}
      openCount={openCount}
      proof={proof}
      today={today}
      trends={trends}
      drops={drops}
    />
  );
}
