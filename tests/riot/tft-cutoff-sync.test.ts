import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/cron/sync-tft-lp-cutoffs/route';
import { saveCutoffSnapshot } from '@/lib/cutoff/storage';
import { fetchRegionCutoffs } from '@/lib/riot/apex-cutoff';
import { fetchRiotApi } from '@/app/services/fetchRiotApi';
import { fetchTftRegionCutoffs } from '@/lib/riot/tft-apex-cutoff';

vi.mock('@/lib/cron-auth', () => ({ isCronAuthorized: () => true }));
vi.mock('@/lib/supabase-admin', () => ({ isSupabaseAdminConfigured: () => true }));
vi.mock('@/lib/cutoff/storage', () => ({ saveCutoffSnapshot: vi.fn() }));
vi.mock('@/app/services/fetchRiotApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/app/services/fetchRiotApi')>()),
  fetchRiotApi: vi.fn(),
}));

const schedule = new NextRequest('https://fixture.test/api/cron/sync-tft-lp-cutoffs');

function fixtureLeague(url: string) {
  if (url.includes('/tft/league/v1/challenger')) return [800, 300];
  if (url.includes('/tft/league/v1/grandmaster')) return [700, 450];
  if (url.includes('/tft/league/v1/master')) return [520, 350];
  return [];
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fetchRiotApi).mockImplementation(async (url) => ({
    entries: fixtureLeague(url).map((leaguePoints) => ({ leaguePoints })),
  }));
});

describe('TFT cutoff synchronization', () => {
  it('captures all 22 region and tier combinations with the TFT product and queue', async () => {
    const response = await GET(schedule);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ saved: 22, errors: 0, queue: 'RANKED_TFT' });
    expect(fetchRiotApi).toHaveBeenCalledTimes(33);
    for (const [url, options] of vi.mocked(fetchRiotApi).mock.calls) {
      expect(url).toMatch(/\/tft\/league\/v1\/.+\?queue=RANKED_TFT$/);
      expect(options).toEqual({ product: 'tft' });
    }
    expect(saveCutoffSnapshot).toHaveBeenCalledWith('NA', 'challenger', {
      cutoffLp: 700, targetLp: 701, playerCount: 2,
    }, 'RANKED_TFT');
    expect(saveCutoffSnapshot).toHaveBeenCalledWith('EUW', 'grandmaster', {
      cutoffLp: 450, targetLp: 451, playerCount: 2,
    }, 'RANKED_TFT');
    await fetchRegionCutoffs('NA');
    expect(vi.mocked(fetchRiotApi).mock.lastCall?.[0]).toContain('/lol/league/v4/');
  });

  it('keeps other regions fresh and does not store a partial regional estimate', async () => {
    const original = vi.mocked(fetchRiotApi).getMockImplementation()!;
    vi.mocked(fetchRiotApi).mockImplementation((url, options) =>
      url.includes('la1.api') && url.includes('/master?')
        ? Promise.resolve({ status: 429, error: 'fixture limited' })
        : original(url, options)
    );
    const response = await GET(schedule);
    expect(await response.json()).toMatchObject({ saved: 20, errors: 2 });
    expect(vi.mocked(saveCutoffSnapshot).mock.calls.every(([region]) => region !== 'LAN')).toBe(true);
  });

  it('rejects malformed TFT payloads while allowing a genuinely empty ladder', async () => {
    vi.mocked(fetchRiotApi).mockResolvedValueOnce({ entries: [{ leaguePoints: '800' }] });
    await expect(fetchTftRegionCutoffs('NA')).rejects.toThrow('Invalid TFT ranked LP');
    vi.mocked(fetchRiotApi).mockResolvedValue({ entries: [] });
    await expect(fetchTftRegionCutoffs('NA')).resolves.toEqual({ challenger: null, grandmaster: null });
  });
});
