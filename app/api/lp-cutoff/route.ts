import { NextRequest, NextResponse } from 'next/server';
import { parseRegionSlug, parseTierSlug } from '@/lib/cutoff/config';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { summarizeCutoff } from '@/lib/cutoff/summarize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = parseRegionSlug(searchParams.get('region') ?? '');
  const tier = parseTierSlug(searchParams.get('tier') ?? '');

  if (!region || !tier) {
    return NextResponse.json(
      { error: 'Invalid region or tier. Example: /api/lp-cutoff?region=LAN&tier=challenger' },
      { status: 400 }
    );
  }

  // Served exclusively from stored snapshots (populated by the cron); never
  // calls the Riot API on request traffic, to respect rate limits.
  const { snapshots, status } = await getCutoffSnapshots(region, tier, 30);

  const { latest, deltaLp, comparisonHours, series: sorted } = summarizeCutoff(snapshots, 48);

  return NextResponse.json({
    region,
    tier,
    cutoffLp: latest?.cutoffLp ?? null,
    targetLp: latest?.targetLp ?? null,
    playerCount: latest?.playerCount ?? null,
    updatedAt: latest?.capturedAt ?? null,
    deltaLp,
    comparisonHours,
    historyStatus: status,
    history: sorted.map((s) => ({ lp: s.cutoffLp, at: s.capturedAt, targetLp: s.targetLp })),
  }, { status: status === 'unavailable' ? 503 : 200 });
}
