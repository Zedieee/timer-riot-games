import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier, CutoffResult } from '@/lib/riot/apex-cutoff';
import { RANKED_SOLO_QUEUE } from '@/lib/riot/apex-cutoff';
import type { CutoffSnapshot } from './summarize';

const TABLE = 'lp_cutoffs';

interface CutoffRow {
  cutoff_lp: number;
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
    player_count: result.playerCount,
  });

  if (error) {
    throw new Error(`Failed to save cutoff snapshot (${region}/${tier}): ${error.message}`);
  }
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

  const { data, error } = await admin
    .from(TABLE)
    .select('cutoff_lp, player_count, captured_at')
    .eq('region', region)
    .eq('tier', tier)
    .eq('queue', queue)
    .gte('captured_at', sinceIso)
    .order('captured_at', { ascending: true });

  if (error || !data) {
    console.error(`Failed to read cutoff snapshots (${region}/${tier}):`, error?.message);
    return [];
  }

  return (data as CutoffRow[]).map((row) => ({
    cutoffLp: row.cutoff_lp,
    playerCount: row.player_count,
    capturedAt: row.captured_at,
  }));
}
