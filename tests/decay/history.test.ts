
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/decay/route';
import { fetchRiotApi } from '@/app/services/fetchRiotApi';

vi.mock('@/lib/public-rate-limit', () => ({ limitPublicRequest: async () => null }));
vi.mock('@/app/services/fetchRiotApi', async (original) => ({
  ...await original<typeof import('@/app/services/fetchRiotApi')>(),
  getRiotApiKey: () => 'fixture-only',
  fetchRiotApi: vi.fn(),
}));

const fakeFetch = vi.mocked(fetchRiotApi);
const now = Date.parse('2026-12-19T08:00:00Z');

async function query(queue = 'solo') {
  return GET(new NextRequest('https://example.test/api/decay?puuid=fixture&region=NA&regionServer=na1&queue=' + queue));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

const apex = { queueType: 'RANKED_SOLO_5x5', tier: 'MASTER', rank: 'I', leaguePoints: 250, wins: 20, losses: 14 };

describe('decay match-history quality', () => {
  it('preserves rank and skips decay when Riot rate limits the history', async () => {
    fakeFetch.mockResolvedValueOnce([apex]).mockResolvedValueOnce({ error: 'fixture limit', status: 429 });
    const result = await query();
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      rankData: [apex], historyStatus: 'unavailable', matchHistory: [], decay: null,
    });
  });

  it('keeps known matches after a timed out detail without estimating decay', async () => {
    fakeFetch.mockResolvedValueOnce([apex]).mockResolvedValueOnce(['NA1_1', 'NA1_2'])
      .mockRejectedValueOnce(new DOMException('fixture timeout', 'TimeoutError'))
      .mockResolvedValueOnce({ info: { gameStartTimestamp: now - 60_000 } });
    expect(await (await query()).json()).toMatchObject({
      historyStatus: 'partial', matchHistory: [{ matchId: 'NA1_2' }], decay: null,
    });
  });

  it('distinguishes empty history from a failed request', async () => {
    fakeFetch.mockResolvedValueOnce([apex]).mockResolvedValueOnce([]);
    expect(await (await query()).json()).toMatchObject({
      historyStatus: 'empty', matchHistory: [], decay: null,
    });
  });

  it('excludes unranked TFT matches without treating them as failed requests', async () => {
    fakeFetch.mockResolvedValueOnce([{ ...apex, queueType: 'RANKED_TFT' }])
      .mockResolvedValueOnce(['NA1_1', 'NA1_2'])
      .mockResolvedValueOnce({ info: { queue_id: 1090, game_datetime: now - 60_000 } })
      .mockResolvedValueOnce({ info: { queue_id: 1100, game_datetime: now - 120_000 } });
    expect(await (await query('tft')).json()).toMatchObject({
      historyStatus: 'complete', matchHistory: [{ matchId: 'NA1_2' }],
      decay: { isDecayEligible: true, isCurrentlyDecaying: false },
    });
  });
});

