import { NextRequest, NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';
import { isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { fetchApexCutoff } from '@/lib/riot/apex-cutoff';
import { saveCutoffSnapshot } from '@/lib/cutoff/storage';
import { CUTOFF_REGIONS, CUTOFF_TIERS } from '@/lib/cutoff/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SyncEntryResult {
  region: string;
  tier: string;
  status: 'saved' | 'empty' | 'error';
  cutoffLp?: number;
  playerCount?: number;
  message?: string;
}

export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: 'Supabase admin not configured' },
      { status: 500 }
    );
  }

  const results: SyncEntryResult[] = [];

  for (const region of CUTOFF_REGIONS) {
    for (const tier of CUTOFF_TIERS) {
      try {
        const cutoff = await fetchApexCutoff(region, tier);

        if (!cutoff) {
          results.push({ region, tier, status: 'empty' });
          continue;
        }

        await saveCutoffSnapshot(region, tier, cutoff);
        results.push({
          region,
          tier,
          status: 'saved',
          cutoffLp: cutoff.cutoffLp,
          playerCount: cutoff.playerCount,
        });
      } catch (error) {
        console.error(`❌ Cutoff sync failed (${region}/${tier}):`, error);
        results.push({
          region,
          tier,
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  const saved = results.filter((r) => r.status === 'saved').length;

  return NextResponse.json({
    message: 'LP cutoffs synced',
    saved,
    total: results.length,
    results,
  });
}
