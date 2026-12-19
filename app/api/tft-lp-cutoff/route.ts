import { NextRequest, NextResponse } from 'next/server';
import { parseRegionSlug, parseTierSlug } from '@/lib/cutoff/config';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { summarizeCutoff } from '@/lib/cutoff/summarize';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = parseRegionSlug(searchParams.get('region') ?? '');
  const tier = parseTierSlug(searchParams.get('tier') ?? '');

  if (!region || !tier) {
    return NextResponse.json(
      { error: 'Invalid region or tier. Example: /api/tft-lp-cutoff?region=NA&tier=challenger' },
      { status: 400 }
    );
  }

  const { snapshots, status } = await getCutoffSnapshots(region, tier, 30, TFT_RANKED_QUEUE_TYPE);
  const { latest, deltaLp, comparisonHours, series: sorted } = summarizeCutoff(snapshots, 48);

  return NextResponse.json({
    region,
    tier,
    queue: TFT_RANKED_QUEUE_TYPE,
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
