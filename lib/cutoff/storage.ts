import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier, CutoffResult } from '@/lib/riot/apex-cutoff';
import { RANKED_SOLO_QUEUE } from '@/lib/riot/apex-cutoff';
import type { CutoffSnapshot } from './summarize';

const TABLE = 'lp_cutoffs';

// Stay below the default Data API maximum of 1,000 rows per response.
const SNAPSHOT_PAGE_SIZE = 500;

interface CutoffRow {
  id: number;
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

export type CutoffHistory = {
  snapshots: CutoffSnapshot[];
  status: 'available' | 'empty' | 'unavailable';
};

export async function getCutoffSnapshots(
  region: RiotRegion,
  tier: ApexTier,
  days = 30,
  queue: string = RANKED_SOLO_QUEUE
): Promise<CutoffHistory> {
  if (!isSupabaseAdminConfigured()) {
    return { snapshots: [], status: 'empty' };
  }

  const sinceIso = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  const admin = getSupabaseAdmin();
  const snapshots: CutoffSnapshot[] = [];
  let cursor: CutoffRow | undefined;

  while (true) {
    let query = admin.from(TABLE)
      .select('id, cutoff_lp, target_lp, player_count, captured_at')
      .eq('region', region)
      .eq('tier', tier)
      .eq('queue', queue)
      .gte('captured_at', sinceIso)
      .order('captured_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(SNAPSHOT_PAGE_SIZE);
    if (cursor) {
      query = query.or(`captured_at.lt.${cursor.captured_at},and(captured_at.eq.${cursor.captured_at},id.lt.${cursor.id})`);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.error(`Failed to read cutoff snapshots (${region}/${tier}):`, error?.message);
      return { snapshots: [], status: 'unavailable' };
    }

    const rows = data as CutoffRow[];
    for (const row of rows) {
      snapshots.push({ cutoffLp: row.cutoff_lp, targetLp: row.target_lp, playerCount: row.player_count, capturedAt: row.captured_at });
    }
    if (rows.length < SNAPSHOT_PAGE_SIZE) break;
    cursor = rows[rows.length - 1];
  }

  return { snapshots: snapshots.reverse(), status: snapshots.length ? 'available' : 'empty' };
}
