import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getLolCutoff } from '@/app/api/lp-cutoff/route';
import { GET as getTftCutoff } from '@/app/api/tft-lp-cutoff/route';
import { getCutoffSnapshots, saveCutoffSnapshot } from '@/lib/cutoff/storage';

const { from, insert, select, eq, gte, order, limit } = vi.hoisted(() => {
  const insert = vi.fn();
  const limit = vi.fn();
  const query = {
    insert,
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    or: vi.fn().mockReturnThis(),
    then: (resolve: (value: unknown) => void) => limit().then(resolve),
  };
  return { ...query, limit, from: vi.fn(() => query) };
});

vi.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: () => ({ from }),
  isSupabaseAdminConfigured: () => true,
}));

describe('cutoff snapshot contract', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insert.mockResolvedValue({ error: null });
  });

  it.each([
    ['RANKED_SOLO_5x5', getLolCutoff, '/api/lp-cutoff'],
    ['RANKED_TFT', getTftCutoff, '/api/tft-lp-cutoff'],
  ] as const)('stores and serves %s in its own queue', async (queue, handler, route) => {
    await saveCutoffSnapshot('NA', 'challenger', { cutoffLp: 800, targetLp: 801, playerCount: 2 }, queue);
    expect(from).toHaveBeenCalledWith('lp_cutoffs');
    expect(insert).toHaveBeenCalledWith({
      region: 'NA', tier: 'challenger', queue, cutoff_lp: 800, target_lp: 801, player_count: 2,
    });

    const oldAt = '2026-06-25T00:00:00.000Z';
    const newAt = '2026-06-29T00:00:00.000Z';
    limit.mockResolvedValue({ error: null, data: [
      { cutoff_lp: 800, target_lp: 801, player_count: 2, captured_at: newAt },
      { cutoff_lp: 801, target_lp: null, player_count: 2, captured_at: oldAt },
    ] });

    const response = await handler(new NextRequest(`https://example.test${route}?region=NA&tier=challenger`));
    expect(response.status).toBe(200);
    expect(select).toHaveBeenCalledWith('id, cutoff_lp, target_lp, player_count, captured_at');
    expect(eq).toHaveBeenCalledWith('queue', queue);
    expect(gte).toHaveBeenCalledWith('captured_at', expect.any(String));
    expect(order).toHaveBeenCalledWith('captured_at', { ascending: false });
    expect(await response.json()).toMatchObject({
      cutoffLp: 800, targetLp: 801, deltaLp: null,
      history: [{ lp: 801, at: oldAt, targetLp: null }, { lp: 800, at: newAt, targetLp: 801 }],
    });
  });

  it('preserves an older reading that has no recorded target', async () => {
    const capturedAt = '2026-06-25T00:00:00.000Z';
    limit.mockResolvedValue({
      error: null, data: [{ cutoff_lp: 801, target_lp: null, player_count: 2, captured_at: capturedAt }],
    });
    expect(await getCutoffSnapshots('NA', 'challenger'))
      .toEqual({ status: 'available', snapshots: [{ cutoffLp: 801, targetLp: null, playerCount: 2, capturedAt }] });
  });
});
