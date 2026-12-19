import { NextRequest, NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';
import { isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { fetchTftRegionCutoffs } from '@/lib/riot/tft-apex-cutoff';
import { saveCutoffSnapshot } from '@/lib/cutoff/storage';
import { CUTOFF_REGIONS, CUTOFF_TIERS } from '@/lib/cutoff/config';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** 11 regions × 3 TFT league calls. Separate from the LoL cron so a TFT key miss does not stall Solo/Duo. */
export const maxDuration = 300;

interface SyncEntryResult {
  region: string;
  tier: string;
  status: 'saved' | 'empty' | 'error';
  cutoffLp?: number;
  targetLp?: number;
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
  const startedAt = Date.now();

  for (const region of CUTOFF_REGIONS) {
    let cutoffs;
    try {
      cutoffs = await fetchTftRegionCutoffs(region);
    } catch (error) {
      console.error(`❌ TFT cutoff sync failed (${region}):`, error);
      for (const tier of CUTOFF_TIERS) {
        results.push({
          region,
          tier,
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
        });
      }
      continue;
    }

    for (const tier of CUTOFF_TIERS) {
      const cutoff =
        tier === 'challenger' ? cutoffs.challenger : cutoffs.grandmaster;

      if (!cutoff) {
        results.push({ region, tier, status: 'empty' });
        continue;
      }

      try {
        await saveCutoffSnapshot(region, tier, cutoff, TFT_RANKED_QUEUE_TYPE);
        results.push({
          region,
          tier,
          status: 'saved',
          cutoffLp: cutoff.cutoffLp,
          targetLp: cutoff.targetLp,
          playerCount: cutoff.playerCount,
        });
      } catch (error) {
        console.error(`❌ TFT cutoff save failed (${region}/${tier}):`, error);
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
  const errors = results.filter((r) => r.status === 'error').length;
  const durationMs = Date.now() - startedAt;

  const payload = {
    message: saved === 0 ? 'TFT LP cutoffs sync saved nothing' : 'TFT LP cutoffs synced',
    queue: TFT_RANKED_QUEUE_TYPE,
    saved,
    errors,
    total: results.length,
    durationMs,
    results,
  };

  if (saved === 0) {
    console.error('❌ TFT LP cutoff sync completed with 0 saves:', payload);
    return NextResponse.json(payload, { status: 500 });
  }

  if (errors > 0) {
    console.warn(`⚠️ TFT LP cutoff sync partial success: saved=${saved} errors=${errors}`);
  }

  return NextResponse.json(payload);
}
