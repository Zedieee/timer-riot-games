import { getRedisClient } from '@/app/api/lib/redis';
import {
  fetchSupportArticle,
  LOL_PATCH_SCHEDULE,
  TFT_PATCH_SCHEDULE,
} from './cortana-client';
import { parsePatchTable } from './patch-schedule-parser';
import {
  buildLolSeasonFromPatches,
  type LolSeason,
  type SplitNameOverrides,
} from './lol-schedule';
import { buildTftSetsFromPatches, type TftSetRange } from './tft-schedule';
import { fetchTftSetNames } from './tft-set-names';
import {
  isLolSeasonManualLock,
  writeDerivedLolSeason,
} from './season-redis';
import { fetchLolSeasonFromWiki } from './wiki-annual-cycle';

// Manual override keys (edit in KV to set thematic names without a redeploy):
//   lol_split_names → { "2026": { "1": "For Demacia" } }
//   tft_set_names   → { "16": "Lore & Legends" }
//   lol_season_manual_lock → "1" emergency-only: blocks ALL LoL season overwrites
//     (prefer leaving unlocked so wiki Annual Cycle sync can keep dates fresh)
const LOL_SPLIT_NAMES_KEY = 'lol_split_names';
const TFT_SET_NAMES_KEY = 'tft_set_names';

export interface LolSyncResult {
  changed: boolean;
  updatedAt: string;
  season: LolSeason | null;
  source?: 'wiki' | 'patches';
  sourceUrl?: string;
  skippedDueToManualLock?: boolean;
}

export interface TftSyncResult {
  changed: boolean;
  updatedAt: string;
  sets: number;
}

type RedisClient = Awaited<ReturnType<typeof getRedisClient>>;

async function writeIfChanged(
  redis: RedisClient,
  signatureKey: string,
  signature: string
): Promise<boolean> {
  const current = await redis.get<string>(signatureKey);
  return current !== signature;
}

async function readJsonOverride<T>(
  redis: RedisClient,
  key: string
): Promise<T | null> {
  const raw = await redis.get(key);
  if (!raw) {
    return null;
  }

  if (typeof raw === 'object') {
    return raw as T;
  }

  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  return null;
}

export async function syncLolSchedule(
  redis: RedisClient,
  now: Date = new Date()
): Promise<LolSyncResult> {
  // Primary source: League wiki Annual Cycle pages
  //   https://wiki.leagueoflegends.com/en-us/{year}_Annual_Cycle
  // (year rolls automatically; linked Thematic Season pages carry real split dates).
  // Fallback: heuristic derivation from Riot's patch-schedule support article.
  let season: LolSeason | null = null;
  let source: 'wiki' | 'patches' = 'patches';
  let sourceUrl: string | undefined;
  let updatedAt = '';

  try {
    const fromWiki = await fetchLolSeasonFromWiki(now);
    if (fromWiki) {
      season = fromWiki.season;
      source = 'wiki';
      sourceUrl = fromWiki.sourceUrl;
      updatedAt = now.toISOString();
      console.log(
        `✅ LoL season synced from wiki (${fromWiki.year}): ${fromWiki.sourceUrl}`
      );
    }
  } catch (error) {
    console.warn('⚠️ Wiki Annual Cycle sync failed, falling back to patch schedule:', error);
  }

  if (!season) {
    const article = await fetchSupportArticle(LOL_PATCH_SCHEDULE);
    const patches = parsePatchTable(article.content);
    const splitNameOverrides =
      (await readJsonOverride<SplitNameOverrides>(redis, LOL_SPLIT_NAMES_KEY)) ??
      {};
    season = buildLolSeasonFromPatches(patches, now, splitNameOverrides);
    updatedAt = article.updatedAt;
    source = 'patches';
  }

  if (!season) {
    return { changed: false, updatedAt, season: null, source };
  }

  // Emergency-only: when set, skip overwrites so a temporary manual correction sticks.
  // Leave unlocked in normal operation so wiki sync can keep dates fresh.
  if (await isLolSeasonManualLock(redis)) {
    console.log(
      '🔒 lol_season_manual_lock active — skipping overwrite of season/split dates'
    );
    return {
      changed: false,
      updatedAt,
      season,
      source,
      sourceUrl,
      skippedDueToManualLock: true,
    };
  }

  const signature = JSON.stringify({ source, season });
  const changed = await writeIfChanged(redis, 'lol_schedule_signature', signature);

  if (changed) {
    await writeDerivedLolSeason(redis, season);
    await redis.set('lol_schedule_signature', signature);
    await redis.set('lol_schedule_updated_at', updatedAt);
    if (sourceUrl) {
      await redis.set('lol_schedule_source_url', sourceUrl);
    }
  }

  return { changed, updatedAt, season, source, sourceUrl };
}

export async function syncTftSchedule(
  redis: RedisClient
): Promise<TftSyncResult> {
  const article = await fetchSupportArticle(TFT_PATCH_SCHEDULE);
  const patches = parsePatchTable(article.content);

  // Names precedence: KV override > CommunityDragon > in-code map > "Set {N}".
  let communityNames: Record<number, string> = {};
  try {
    communityNames = await fetchTftSetNames();
  } catch (error) {
    console.warn('⚠️ No se pudieron obtener nombres de set TFT (CommunityDragon):', error);
  }

  const kvOverrides =
    (await readJsonOverride<Record<string, string>>(redis, TFT_SET_NAMES_KEY)) ?? {};
  const names: Record<number, string> = { ...communityNames };
  for (const [setNumber, name] of Object.entries(kvOverrides)) {
    names[Number(setNumber)] = name;
  }

  const sets: TftSetRange[] = buildTftSetsFromPatches(patches, names);

  if (sets.length === 0) {
    return { changed: false, updatedAt: article.updatedAt, sets: 0 };
  }

  const signature = JSON.stringify(sets);
  const changed = await writeIfChanged(redis, 'tft_schedule_signature', signature);

  if (changed) {
    await redis.set('tft_sets', JSON.stringify(sets));
    await redis.set('tft_schedule_signature', signature);
    await redis.set('tft_schedule_updated_at', article.updatedAt);
  }

  return { changed, updatedAt: article.updatedAt, sets: sets.length };
}

export async function syncPatchSchedules(now: Date = new Date()): Promise<{
  lol: LolSyncResult;
  tft: TftSyncResult;
}> {
  const redis = await getRedisClient();
  const [lol, tft] = await Promise.all([
    syncLolSchedule(redis, now),
    syncTftSchedule(redis),
  ]);

  return { lol, tft };
}
