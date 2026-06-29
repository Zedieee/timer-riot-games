import { NextRequest, NextResponse } from 'next/server';
import { parseRegionSlug, parseTierSlug } from '@/lib/cutoff/config';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { summarizeCutoff } from '@/lib/cutoff/summarize';
import { fetchApexCutoff } from '@/lib/riot/apex-cutoff';

export const runtime = 'nodejs';
export const revalidate = 300;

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

  let series = await getCutoffSnapshots(region, tier, 30);

  if (series.length === 0) {
    try {
      const live = await fetchApexCutoff(region, tier);
      if (live) {
        series = [
          {
            cutoffLp: live.cutoffLp,
            playerCount: live.playerCount,
            capturedAt: new Date().toISOString(),
          },
        ];
      }
    } catch (error) {
      console.error(`Live cutoff fallback failed (${region}/${tier}):`, error);
    }
  }

  const { latest, deltaLp, comparisonHours, series: sorted } = summarizeCutoff(series, 48);

  return NextResponse.json({
    region,
    tier,
    cutoffLp: latest?.cutoffLp ?? null,
    playerCount: latest?.playerCount ?? null,
    updatedAt: latest?.capturedAt ?? null,
    deltaLp,
    comparisonHours,
    history: sorted.map((s) => ({ lp: s.cutoffLp, at: s.capturedAt })),
  });
}
