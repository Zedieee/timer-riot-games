import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRedisClient } from '@/app/api/lib/redis';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import { fetchSupportArticle } from '@/lib/riot/cortana-client';
import type { LolSeason } from '@/lib/riot/lol-schedule';
import { RANKED_2026_CALENDAR } from '@/lib/riot/ranked-calendar';
import { syncLolSeasonPreferWiki } from '@/lib/riot/sync-schedules';
import { syncLolSchedule } from '@/lib/riot/sync-to-redis';
import { fetchLolSeasonFromWiki } from '@/lib/riot/wiki-annual-cycle';

vi.mock('@/app/api/lib/redis', () => ({ getRedisClient: vi.fn() }));
vi.mock('@/lib/riot/cortana-client', () => ({
  fetchSupportArticle: vi.fn(),
  LOL_PATCH_SCHEDULE: {},
  TFT_PATCH_SCHEDULE: {},
}));
vi.mock('@/lib/riot/wiki-annual-cycle', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/riot/wiki-annual-cycle')>(),
  fetchLolSeasonFromWiki: vi.fn(),
}));

const end = '2027-01-07T07:59:59.000Z';
const oldEnd = '2027-01-08T08:00:00.000Z';
const stale: LolSeason = {
  startDate: '2026-01-08T08:00:00.000Z',
  endDate: oldEnd,
  seasonName: 'Season 2026',
  splits: [
    { splitNumber: 2, splitName: 'Pandemonium', startDate: '2026-04-29T07:00:00.000Z', endDate: '2026-07-29T07:00:00.000Z' },
    { splitNumber: 3, splitName: 'Classic', startDate: '2026-07-29T07:00:00.000Z', endDate: oldEnd },
  ],
};
const next: LolSeason = {
  startDate: '2027-01-06T08:00:00.000Z',
  endDate: '2028-01-08T08:00:00.000Z',
  seasonName: 'Season 2027',
  splits: [],
};
const store = new Map<string, unknown>();
const set = vi.fn(async (key: string, value: unknown) => { store.set(key, value); });
const redis = {
  get: async <T = unknown>(key: string) => (store.get(key) as T | undefined) ?? null,
  set,
} as unknown as Awaited<ReturnType<typeof getRedisClient>>;
const fetchOutsideMocks = vi.fn(() => { throw new Error('Unexpected network request'); });

function seedSeason(season: LolSeason) {
  store.set('lol_season_start', season.startDate);
  store.set('lol_season_end', season.endDate);
  store.set('lol_season_name', season.seasonName);
  store.set('lol_season_splits', JSON.stringify(season.splits));
}

function mockWiki(season: LolSeason) {
  vi.mocked(fetchLolSeasonFromWiki).mockResolvedValue({
    year: new Date(season.startDate).getUTCFullYear(),
    season,
    sourceUrl: 'https://example.test/wiki',
  });
}

beforeEach(() => {
  store.clear();
  vi.resetAllMocks();
  set.mockImplementation(async (key, value) => { store.set(key, value); });
  fetchOutsideMocks.mockImplementation(() => { throw new Error('Unexpected network request'); });
  vi.stubGlobal('fetch', fetchOutsideMocks);
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test');
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-07T06:30:00Z'));
  vi.mocked(getRedisClient).mockResolvedValue(redis);
  mockWiki(stale);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  expect(fetchOutsideMocks).not.toHaveBeenCalled();
});

describe('reading the LoL calendar', () => {
  it('corrects the legacy end and the final split without writing Redis', async () => {
    seedSeason(stale);
    store.delete('lol_season_end');
    store.set('lol_season_end_date', oldEnd);

    expect(await getSeasonData()).toMatchObject({
      endDate: end,
      splits: [stale.splits[0], { ...stale.splits[1], endDate: end }],
    });
    expect(set).not.toHaveBeenCalled();
  });

  it('uses the verified fixture with empty or unavailable Redis', async () => {
    expect(await getSeasonData()).toMatchObject({ endDate: end });
    vi.mocked(getRedisClient).mockRejectedValue(new Error('Simulated Redis outage'));
    expect(await getSeasonData()).toMatchObject({ endDate: end });
    expect(set).not.toHaveBeenCalled();
    expect(fetchSupportArticle).not.toHaveBeenCalled();
  });

  it('returns the last verified calendar on an incomplete Redis read after the cutoff', async () => {
    vi.setSystemTime(new Date('2027-02-01T09:00:00Z'));
    store.set('lol_season_start', 'invalid');
    store.set('lol_season_end', '2028-01-01T00:00:00Z');
    store.set('lol_season_name', 'Invalid cached season');
    vi.stubEnv('PERPLEXITY_API_KEY', 'fictitious-key');
    expect(await getSeasonData()).toMatchObject({ seasonName: 'Season 2026', endDate: end });
    expect(set).not.toHaveBeenCalled();
    expect(fetchLolSeasonFromWiki).not.toHaveBeenCalled();
    expect(fetchSupportArticle).not.toHaveBeenCalled();
  });

  it('keeps a manually locked season and reports a cutoff discrepancy', async () => {
    seedSeason(stale);
    store.set('lol_season_manual_lock', '1');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(await getSeasonData()).toEqual(stale);
      expect(warning).toHaveBeenCalledWith(expect.stringContaining('manually locked'));
      expect(set).not.toHaveBeenCalled();
    } finally {
      warning.mockRestore();
    }
  });

  it('guards the remaining 2026 window and preserves later data after that window', async () => {
    seedSeason(next);
    expect(await getSeasonData()).toMatchObject({ seasonName: 'Season 2026', endDate: end });
    vi.setSystemTime(new Date(end));
    expect(await getSeasonData()).toEqual(next);
  });
});

describe('syncing the LoL calendar', () => {
  it('persists the official cutoff after a stale wiki response and repairs live keys on retry', async () => {
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ changed: true, source: 'official' });
    expect(store.get('lol_season_end')).toBe(end);
    expect(store.get('lol_schedule_source_url')).toBe(RANKED_2026_CALENDAR.sources.seasonEnd);
    expect(JSON.parse(String(store.get('lol_season_splits')))).toEqual([
      stale.splits[0], { ...stale.splits[1], endDate: end },
    ]);

    set.mockClear();
    store.set('lol_schedule_signature', JSON.parse(String(store.get('lol_schedule_signature'))));
    store.set('lol_season_splits', JSON.parse(String(store.get('lol_season_splits'))));
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ changed: false });
    expect(set).not.toHaveBeenCalled();
    store.set('lol_season_end', oldEnd);
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ changed: true });
    expect(store.get('lol_season_end')).toBe(end);
  });

  it('uses the verified fixture if the wiki is unavailable and honors a lock even with empty data', async () => {
    vi.mocked(fetchLolSeasonFromWiki).mockResolvedValue(null);
    store.set('lol_season_manual_lock', true);
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ skippedDueToManualLock: true });
    expect(set).not.toHaveBeenCalled();
    store.delete('lol_season_manual_lock');
    await syncLolSeasonPreferWiki(redis);
    expect(store.get('lol_season_end')).toBe(end);
  });

  it('retries a partial Redis write without losing the selected Wiki splits', async () => {
    seedSeason(stale);
    set.mockImplementation(async (key, value) => {
      if (key === 'lol_season_splits') throw new Error('Simulated Redis write failure');
      store.set(key, value);
    });
    await expect(syncLolSeasonPreferWiki(redis)).rejects.toThrow('Simulated Redis write failure');
    expect(store.has('lol_schedule_signature')).toBe(false);

    set.mockImplementation(async (key, value) => { store.set(key, value); });
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ changed: true });
    expect(JSON.parse(String(store.get('lol_season_splits')))).toEqual([
      stale.splits[0], { ...stale.splits[1], endDate: end },
    ]);
  });

  it('does not roll a newer stored season back to the fallback fixture', async () => {
    vi.setSystemTime(new Date('2027-01-08T12:00:00Z'));
    seedSeason(next);
    vi.mocked(fetchLolSeasonFromWiki).mockResolvedValue(null);
    expect(await syncLolSeasonPreferWiki(redis)).toMatchObject({ changed: false });
    expect(set).not.toHaveBeenCalled();
  });

  it('does not let a next-year wiki or patch schedule truncate the 2026 cutoff', async () => {
    mockWiki(next);
    expect((await syncLolSeasonPreferWiki(redis)).season?.endDate).toBe(end);
    vi.mocked(fetchSupportArticle).mockResolvedValue({
      updatedAt: '2027-01-01T00:00:00Z',
      content: '<table><tr><td>27.01</td><td>January 6, 2027 (Wednesday)</td></tr></table>',
    } as Awaited<ReturnType<typeof fetchSupportArticle>>);
    expect((await syncLolSchedule(redis)).season?.endDate).toBe(end);
    expect(store.get('lol_season_name')).toBe('Season 2026');
  });
});
