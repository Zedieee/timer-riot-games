import type { LolSeason, LolSplit } from './lol-schedule';

/**
 * Live Redis keys read by getSeasonData() / the public site.
 * Do NOT use the legacy `lol_season_*_date` keys — those are dead and ignored by the UI.
 */
export const LOL_SEASON_START_KEY = 'lol_season_start';
export const LOL_SEASON_END_KEY = 'lol_season_end';
export const LOL_SEASON_NAME_KEY = 'lol_season_name';
export const LOL_SEASON_SPLITS_KEY = 'lol_season_splits';

/**
 * When set to "1" / "true", `syncLolSchedule` will not overwrite season/split dates.
 * Emergency override only — leave unlocked so the daily wiki Annual Cycle sync
 * can keep dates fresh. Set via `/api/update-season` with `manualLock: true`.
 */
export const LOL_SEASON_MANUAL_LOCK_KEY = 'lol_season_manual_lock';

type RedisLike = {
  get: <T = unknown>(key: string) => Promise<T | null>;
  set: (key: string, value: string) => Promise<unknown>;
};

export function isTruthyLock(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

export async function isLolSeasonManualLock(redis: RedisLike): Promise<boolean> {
  const value = await redis.get(LOL_SEASON_MANUAL_LOCK_KEY);
  return isTruthyLock(value);
}

export async function setLolSeasonManualLock(
  redis: RedisLike,
  locked: boolean
): Promise<void> {
  await redis.set(LOL_SEASON_MANUAL_LOCK_KEY, locked ? '1' : '0');
}

export interface WriteLolSeasonInput {
  startDate?: string;
  endDate?: string;
  seasonName?: string;
  splits?: LolSplit[];
  /** When true, blocks wiki/patch sync overwrites. Defaults to false so sync stays active. */
  manualLock?: boolean;
}

export async function writeLolSeasonToRedis(
  redis: RedisLike,
  input: WriteLolSeasonInput
): Promise<void> {
  if (input.startDate) {
    await redis.set(LOL_SEASON_START_KEY, input.startDate);
  }
  if (input.endDate) {
    await redis.set(LOL_SEASON_END_KEY, input.endDate);
  }
  if (input.seasonName) {
    await redis.set(LOL_SEASON_NAME_KEY, input.seasonName);
  }
  if (input.splits && input.splits.length > 0) {
    await redis.set(LOL_SEASON_SPLITS_KEY, JSON.stringify(input.splits));
  }

  // Only touch the lock key when the caller is explicit about it.
  if (typeof input.manualLock === 'boolean') {
    await setLolSeasonManualLock(redis, input.manualLock);
  }
}

export async function writeDerivedLolSeason(
  redis: RedisLike,
  season: LolSeason
): Promise<void> {
  await redis.set(LOL_SEASON_START_KEY, season.startDate);
  await redis.set(LOL_SEASON_END_KEY, season.endDate);
  await redis.set(LOL_SEASON_NAME_KEY, season.seasonName);
  await redis.set(LOL_SEASON_SPLITS_KEY, JSON.stringify(season.splits));
}
