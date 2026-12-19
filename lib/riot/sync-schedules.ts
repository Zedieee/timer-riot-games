import { getRedisClient } from '@/app/api/lib/redis';
import { persistSyncedLolSeason, syncLolSchedule, syncTftSchedule, type LolSyncResult } from './sync-to-redis';
import { fetchLolSeasonFromWiki } from './wiki-annual-cycle';
import { getActiveAnnualCycleFixture } from './annual-cycle-fixture';

type RedisClient = Awaited<ReturnType<typeof getRedisClient>>;

/**
 * Prefer League wiki Annual Cycle dates → checked-in fixture → patch heuristics.
 * Node.js-only — do not import this module from Edge routes / getSeasonData.
 */
export async function syncLolSeasonPreferWiki(
  redis: RedisClient,
  now: Date = new Date()
): Promise<LolSyncResult> {
  const fromWiki = await fetchLolSeasonFromWiki(now).catch((error: unknown) => {
    console.warn('Wiki Annual Cycle fetch failed:', error);
    return null;
  });
  if (fromWiki) {
    return persistSyncedLolSeason(
      redis, fromWiki.season, 'wiki', now.toISOString(), now, fromWiki.sourceUrl
    );
  }

  const fixture = getActiveAnnualCycleFixture(now);
  if (fixture) {
    return persistSyncedLolSeason(
      redis, fixture.season, 'fixture', now.toISOString(), now, fixture.sourceUrl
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
