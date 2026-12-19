import { afterEach, describe, expect, it, vi } from 'vitest';
import sets from '@/lib/tft-sets.json';
import { getRedisClient } from '@/app/api/lib/redis';
import { getTftSeasonData, getTftSetByDate } from '@/app/api/lib/getTftSeasonData';

vi.mock('@/app/api/lib/redis', () => ({ getRedisClient: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('TFT release calendar', () => {
  it.each([
    ['2026-08-26T07:00:00.000Z', 17, 18],
    ['2026-12-02T08:00:00.000Z', 18, 19],
  ])('selects the right set on both sides of %s', (boundary, previous, next) => {
    const time = Date.parse(boundary);
    expect(getTftSetByDate(sets, new Date(time - 1))?.setNumber).toBe(previous);
    expect(getTftSetByDate(sets, new Date(time))?.setNumber).toBe(next);
    expect(getTftSetByDate(sets, new Date(time + 1))?.setNumber).toBe(next);
  });

  it('keeps every fallback range contiguous and well-ordered', () => {
    for (const [index, set] of sets.entries()) {
      expect(Date.parse(set.start)).toBeLessThan(Date.parse(set.end));
      if (index > 0) {
        expect(set.start).toBe(sets[index - 1].end);
        expect(set.setNumber).toBe(sets[index - 1].setNumber + 1);
      }
    }
  });

  it.each(['stale', 'invalid'])('uses the published date with %s Redis data', async (cache) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'));
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test');
    const staleSets = sets.slice(0, 4).map((set) => set.setNumber === 19 ? {
      ...set, name: 'Set 19 (TBD)', start: '2026-11-18T08:00:00.000Z',
      end: cache === 'invalid' ? 'not a date' : set.end,
    } : set);
    const get = vi.fn().mockResolvedValue(JSON.stringify(staleSets));
    vi.mocked(getRedisClient).mockResolvedValue({ get } as unknown as Awaited<ReturnType<typeof getRedisClient>>);

    expect(await getTftSeasonData()).toMatchObject({ setNumber: 18, endDateEstimated: false });
    vi.setSystemTime(new Date('2026-12-02T08:00:00.000Z'));
    expect(await getTftSeasonData()).toMatchObject({
      setNumber: 19, setName: 'Prismatic Tour', endDateEstimated: true,
    });
    expect(get).toHaveBeenCalledWith('tft_sets');
  });
});
