import { getRedisClient } from '@/app/api/lib/redis';
import {
  isLolSeasonManualLock,
  writeDerivedLolSeason,
} from './season-redis';
import { syncLolSchedule, syncTftSchedule, type LolSyncResult } from './sync-to-redis';
import { fetchLolSeasonFromWiki } from './wiki-annual-cycle';

type RedisClient = Awaited<ReturnType<typeof getRedisClient>>;

/**
 * Prefer League wiki Annual Cycle dates; fall back to patch-schedule heuristics.
 * Node.js-only — do not import this module from Edge routes / getSeasonData.
 */
export async function syncLolSeasonPreferWiki(
  redis: RedisClient,
  now: Date = new Date()
): Promise<LolSyncResult> {
  try {
    const fromWiki = await fetchLolSeasonFromWiki(now);
    if (fromWiki) {
      if (await isLolSeasonManualLock(redis)) {
        console.log(
          '🔒 lol_season_manual_lock active — skipping overwrite of season/split dates'
        );
        return {
          changed: false,
          updatedAt: now.toISOString(),
          season: fromWiki.season,
          source: 'wiki',
          sourceUrl: fromWiki.sourceUrl,
          skippedDueToManualLock: true,
        };
      }

      const signature = JSON.stringify({
        source: 'wiki',
        season: fromWiki.season,
      });
      const current = await redis.get<string>('lol_schedule_signature');
      const changed = current !== signature;

      if (changed) {
        await writeDerivedLolSeason(redis, fromWiki.season);
        await redis.set('lol_schedule_signature', signature);
        await redis.set('lol_schedule_updated_at', now.toISOString());
        await redis.set('lol_schedule_source_url', fromWiki.sourceUrl);
      }

      console.log(
        `✅ LoL season synced from wiki (${fromWiki.year}): ${fromWiki.sourceUrl}`
      );

      return {
        changed,
        updatedAt: now.toISOString(),
        season: fromWiki.season,
        source: 'wiki',
        sourceUrl: fromWiki.sourceUrl,
      };
    }
  } catch (error) {
    console.warn(
      '⚠️ Wiki Annual Cycle sync failed, falling back to patch schedule:',
      error
    );
  }

  return syncLolSchedule(redis, now);
}

export async function syncPatchSchedules(now: Date = new Date()): Promise<{
  lol: LolSyncResult;
  tft: Awaited<ReturnType<typeof syncTftSchedule>>;
}> {
  const redis = await getRedisClient();
  const [lol, tft] = await Promise.all([
    syncLolSeasonPreferWiki(redis, now),
    syncTftSchedule(redis),
  ]);

  return { lol, tft };
}
