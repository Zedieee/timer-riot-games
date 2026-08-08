import { getRedisClient } from '@/app/api/lib/redis';
import {
  isLolSeasonManualLock,
  writeDerivedLolSeason,
} from './season-redis';
import { syncLolSchedule, syncTftSchedule, type LolSyncResult } from './sync-to-redis';
import { fetchLolSeasonFromWiki } from './wiki-annual-cycle';
import { getActiveAnnualCycleFixture } from './annual-cycle-fixture';

type RedisClient = Awaited<ReturnType<typeof getRedisClient>>;

async function writeSeasonSource(
  redis: RedisClient,
  season: LolSyncResult['season'],
  source: 'wiki' | 'fixture',
  sourceUrl: string,
  now: Date
): Promise<LolSyncResult> {
  if (!season) {
    return {
      changed: false,
      updatedAt: now.toISOString(),
      season: null,
      source,
    };
  }

  if (await isLolSeasonManualLock(redis)) {
    console.log(
      '🔒 lol_season_manual_lock active — skipping overwrite of season/split dates'
    );
    return {
      changed: false,
      updatedAt: now.toISOString(),
      season,
      source,
      sourceUrl,
      skippedDueToManualLock: true,
    };
  }

  const signature = JSON.stringify({ source, season });
  const current = await redis.get<string>('lol_schedule_signature');
  const changed = current !== signature;

  if (changed) {
    await writeDerivedLolSeason(redis, season);
    await redis.set('lol_schedule_signature', signature);
    await redis.set('lol_schedule_updated_at', now.toISOString());
    await redis.set('lol_schedule_source_url', sourceUrl);
  }

  return {
    changed,
    updatedAt: now.toISOString(),
    season,
    source,
    sourceUrl,
  };
}

/**
 * Prefer League wiki Annual Cycle dates → checked-in fixture → patch heuristics.
 * Node.js-only — do not import this module from Edge routes / getSeasonData.
 */
export async function syncLolSeasonPreferWiki(
  redis: RedisClient,
  now: Date = new Date()
): Promise<LolSyncResult> {
  try {
    const fromWiki = await fetchLolSeasonFromWiki(now);
    if (fromWiki) {
      const result = await writeSeasonSource(
        redis,
        fromWiki.season,
        'wiki',
        fromWiki.sourceUrl,
        now
      );
      if (!result.skippedDueToManualLock) {
        console.log(
          `✅ LoL season synced from wiki (${fromWiki.year}): ${fromWiki.sourceUrl}`
        );
      }
      return result;
    }
  } catch (error) {
    console.warn('⚠️ Wiki Annual Cycle sync failed:', error);
  }

  const fixture = getActiveAnnualCycleFixture(now);
  if (fixture) {
    const result = await writeSeasonSource(
      redis,
      fixture.season,
      'fixture',
      fixture.sourceUrl,
      now
    );
    if (!result.skippedDueToManualLock) {
      console.log(
        `✅ LoL season synced from checked-in wiki fixture (${fixture.year})`
      );
    }
    return result;
  }

  console.warn('⚠️ No wiki/fixture available — falling back to patch schedule');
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
