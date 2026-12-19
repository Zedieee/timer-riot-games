import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier, CutoffResult } from '@/lib/riot/apex-cutoff';
import { RANKED_SOLO_QUEUE } from '@/lib/riot/apex-cutoff';
import type { CutoffSnapshot } from './summarize';

const TABLE = 'lp_cutoffs';

/** Cron runs every 30 minutes → ~48 snapshots/day. */
const SNAPSHOTS_PER_DAY = 48;

interface CutoffRow {
  cutoff_lp: number;
  target_lp: number | null;
  player_count: number;
  captured_at: string;
}

export async function saveCutoffSnapshot(
  region: RiotRegion,
  tier: ApexTier,
  result: CutoffResult,
  queue: string = RANKED_SOLO_QUEUE
): Promise<void> {
  const admin = getSupabaseAdmin();
  const { error } = await admin.from(TABLE).insert({
    region,
    tier,
    queue,
    cutoff_lp: result.cutoffLp,
    target_lp: result.targetLp,
    player_count: result.playerCount,
  });

  if (error) {
    throw new Error(`Failed to save cutoff snapshot (${region}/${tier}): ${error.message}`);
  }
}

/**
 * How many rows to pull for a chart window.
 * PostgREST/Supabase defaults to a max of 1000 rows per request — if we ask for
 * ascending order without an explicit newest-first limit, we silently get the
 * *oldest* 1000 rows and the UI freezes on a stale "last updated".
 */
export function cutoffSnapshotLimit(days: number): number {
  const estimated = Math.ceil(days * SNAPSHOTS_PER_DAY);
  // Keep enough headroom for the full window, but stay under typical max-rows caps.
  return Math.min(Math.max(estimated, 100), 2000);
}

export async function getCutoffSnapshots(
  region: RiotRegion,
  tier: ApexTier,
  days = 30,
  queue: string = RANKED_SOLO_QUEUE
): Promise<CutoffSnapshot[]> {
  if (!isSupabaseAdminConfigured()) {
    return [];
  }

  const sinceIso = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  const admin = getSupabaseAdmin();
  const limit = cutoffSnapshotLimit(days);

  // Newest first + explicit limit so we always include the latest snapshot.
  const { data, error } = await admin
    .from(TABLE)
    .select('cutoff_lp, target_lp, player_count, captured_at')
    .eq('region', region)
    .eq('tier', tier)
    .eq('queue', queue)
    .gte('captured_at', sinceIso)
    .order('captured_at', { ascending: false })
    .limit(limit);

  if (error || !data) {
    console.error(`Failed to read cutoff snapshots (${region}/${tier}):`, error?.message);
    return [];
  }

  // Reverse to chronological order for charts / summarizeCutoff.
  return (data as CutoffRow[])
    .slice()
    .reverse()
    .map((row) => ({
      cutoffLp: row.cutoff_lp,
      targetLp: row.target_lp,
      playerCount: row.player_count,
      capturedAt: row.captured_at,
    }));
}
