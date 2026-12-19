import { describe, expect, it, vi } from 'vitest';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';

const { requests, query } = vi.hoisted(() => {
  const requests = vi.fn();
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    or: vi.fn().mockReturnThis(),
    then: (resolve: (value: unknown) => void) => requests().then(resolve),
  };
  return { requests, query };
});

vi.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: () => ({ from: () => query }),
  isSupabaseAdminConfigured: () => true,
}));

describe('cutoff history pagination', () => {
  it('reads all 30 days in chronological order with a stable tie breaker', async () => {
    const rows = Array.from({ length: 1440 }, (_, index) => ({
      id: 1440 - index,
      cutoff_lp: 1600 - index,
      player_count: 300,
      target_lp: 1601 - index,
      captured_at: new Date(Date.UTC(2026, 11, 19) - (index === 500 ? 499 : index) * 30 * 60 * 1000).toISOString(),
    }));
    requests.mockResolvedValueOnce({ data: rows.slice(0, 500) })
      .mockResolvedValueOnce({ data: rows.slice(500, 1000) })
      .mockResolvedValueOnce({ data: rows.slice(1000) });
    const history = await getCutoffSnapshots('NA', 'challenger', 30);
    expect(history.status).toBe('available');
    expect(history.snapshots.map(({ cutoffLp }) => cutoffLp))
      .toEqual(rows.map(({ cutoff_lp }) => cutoff_lp).reverse());
    expect(requests).toHaveBeenCalledTimes(3);
    expect(query.order).toHaveBeenCalledWith('id', { ascending: false });
    expect(query.or.mock.calls[0][0]).toContain(`id.lt.${rows[499].id}`);
    expect(query.or.mock.calls[1][0]).toContain(`id.lt.${rows[999].id}`);
  });

  it('distinguishes an empty result from a failed read', async () => {
    requests.mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ error: { message: 'fixture error' } });
    expect(await getCutoffSnapshots('NA', 'grandmaster')).toEqual({ snapshots: [], status: 'empty' });
    expect(await getCutoffSnapshots('NA', 'grandmaster')).toEqual({ snapshots: [], status: 'unavailable' });
  });
});
