import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeTrends } from "@/lib/radar/trends";
import { computeDrops } from "@/lib/radar/drops";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

// Read-only diagnostics: which topics independent expert sources are writing
// about. Protected by CRON_SECRET; writes nothing.
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "cron_not_configured" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const days = Number(req.nextUrl.searchParams.get("days") ?? 7) || 7;
  const minSources = Number(req.nextUrl.searchParams.get("min") ?? 2) || 2;
  const result = await computeTrends(prisma as any, { days, minSources, limit: 40 });

  // Per-publisher headline counts, to see which expert feeds actually deliver.
  const since = new Date(Date.now() - days * 24 * 3600 * 1000);
  const perSource = await prisma.signal.groupBy({
    by: ["sourceId"],
    where: { observedAt: { gte: since }, source: { sourceType: { in: ["RSS", "NEWSROOM"] } } },
    _count: { _all: true },
  });
  const names = await prisma.source.findMany({
    where: { id: { in: perSource.map((p) => p.sourceId) } },
    select: { id: true, name: true },
  });
  const nameById = new Map(names.map((n) => [n.id, n.name]));
  const drops = await computeDrops(prisma as any, { days: 21, limit: 25 });
  return NextResponse.json({
    drops: {
      scanned: drops.scanned,
      upcoming: drops.upcoming.map((d) => ({ date: d.date, kind: d.kind, hype: d.hype, label: d.label, src: d.sources.map((s) => s.name), t: d.sources[0]?.title })),
      expected: drops.expected.map((d) => ({ period: d.period, hype: d.hype, label: d.label, t: d.sources[0]?.title })),
    },
    ...result,
    perSource: perSource
      .map((p) => ({ source: nameById.get(p.sourceId) ?? p.sourceId, headlines: p._count._all }))
      .sort((a, b) => b.headlines - a.headlines),
  });
}
