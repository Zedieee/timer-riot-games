import { describe, expect, it } from 'vitest';
import {
  isTruthyLock,
  LOL_SEASON_END_KEY,
  LOL_SEASON_MANUAL_LOCK_KEY,
  LOL_SEASON_NAME_KEY,
  LOL_SEASON_SPLITS_KEY,
  LOL_SEASON_START_KEY,
  writeLolSeasonToRedis,
} from '../../lib/riot/season-redis';

describe('season-redis helpers', () => {
  it('treats common truthy lock values as locked', () => {
    expect(isTruthyLock('1')).toBe(true);
    expect(isTruthyLock('true')).toBe(true);
    expect(isTruthyLock(true)).toBe(true);
    expect(isTruthyLock(1)).toBe(true);
    expect(isTruthyLock('0')).toBe(false);
    expect(isTruthyLock('false')).toBe(false);
    expect(isTruthyLock(null)).toBe(false);
  });

  it('writes live season keys (not legacy *_date) and does not lock by default', async () => {
    const store = new Map<string, string>();
    const redis = {
      get: async <T = unknown>(key: string) => (store.get(key) as T) ?? null,
      set: async (key: string, value: string) => {
        store.set(key, value);
      },
    };

    const splits = [
      {
        splitNumber: 1,
        splitName: 'For Demacia',
        startDate: '2026-01-08T00:00:00.000Z',
        endDate: '2026-04-30T23:59:59.000Z',
      },
    ];

    await writeLolSeasonToRedis(redis, {
      startDate: '2026-01-08T00:00:00.000Z',
      endDate: '2027-01-08T00:00:00.000Z',
      seasonName: 'Season 15',
      splits,
    });

    expect(store.get(LOL_SEASON_START_KEY)).toBe('2026-01-08T00:00:00.000Z');
    expect(store.get(LOL_SEASON_END_KEY)).toBe('2027-01-08T00:00:00.000Z');
    expect(store.get(LOL_SEASON_NAME_KEY)).toBe('Season 15');
    expect(store.get(LOL_SEASON_SPLITS_KEY)).toBe(JSON.stringify(splits));
    expect(store.has(LOL_SEASON_MANUAL_LOCK_KEY)).toBe(false);
    expect(store.has('lol_season_start_date')).toBe(false);
    expect(store.has('lol_season_end_date')).toBe(false);
  });

  it('can lock or unlock when manualLock is explicit', async () => {
    const store = new Map<string, string>();
    const redis = {
      get: async <T = unknown>(key: string) => (store.get(key) as T) ?? null,
      set: async (key: string, value: string) => {
        store.set(key, value);
      },
    };

    await writeLolSeasonToRedis(redis, {
      endDate: '2027-01-08T00:00:00.000Z',
      manualLock: true,
    });
    expect(store.get(LOL_SEASON_MANUAL_LOCK_KEY)).toBe('1');

    await writeLolSeasonToRedis(redis, {
      endDate: '2027-01-08T00:00:00.000Z',
      manualLock: false,
    });
    expect(store.get(LOL_SEASON_MANUAL_LOCK_KEY)).toBe('0');
  });
});
