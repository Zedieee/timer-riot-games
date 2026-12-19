import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as decay } from '@/app/api/decay/route';
import { GET as pageViews } from '@/app/api/page-views/route';
import { GET as articleViews, POST as incrementArticleViews } from '@/app/api/news/views/route';
import { POST as subscribe } from '@/app/api/newsletter/subscribe/route';
import { GET as og } from '@/app/api/og/route';
import { fetchRiotApi } from '@/app/services/fetchRiotApi';
import { limitPublicRequest } from '@/lib/public-rate-limit';

const mocks = vi.hoisted(() => ({
  eval: vi.fn(),
  incr: vi.fn(),
  fetch: vi.fn(),
  database: vi.fn(),
  email: vi.fn(),
}));

vi.mock('@/app/api/lib/redis', () => ({
  getRedisClient: async () => ({ eval: mocks.eval, incr: mocks.incr }),
}));
vi.mock('@/lib/supabase-admin', () => ({
  getSupabaseAdmin: mocks.database,
  isSupabaseAdminConfigured: () => true,
}));
vi.mock('@/lib/newsletter/resend-client', () => ({ subscribeResendContact: mocks.email }));

function request(path: string, body?: object, ip = '192.0.2.10') {
  return new NextRequest('https://fixtures.example.invalid' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-vercel-forwarded-for': ip, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const cappedDecayPath = '/api/decay?puuid=fixture-account&region=NA&regionServer=na1';

beforeEach(() => {
  vi.stubEnv('VERCEL', '1');
  vi.stubEnv('NEXT_API_RIOT_API_KEY', 'fixture-lol-key');
  vi.stubEnv('NEXT_API_RIOT_API_KEY_TFT', 'fixture-tft-key');
  mocks.fetch.mockRejectedValue(new Error('Network disabled for tests'));
  vi.stubGlobal('fetch', mocks.fetch);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('public API rate limits', () => {
  it('admits concurrent requests only up to the quota and isolates clients and routes', async () => {
    const counts = new Map<string, number>();
    mocks.eval.mockImplementation(async (_script, [key]: [string], [ttl]: [number]) => {
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return [count, ttl];
    });

    const results = await Promise.all(Array.from({ length: 7 }, () =>
      limitPublicRequest(request('/api/newsletter/subscribe'), 'newsletter')));
    expect(results.filter((response) => response === null)).toHaveLength(5);
    expect(results.filter((response) => response?.status === 429)).toHaveLength(2);

    expect(await limitPublicRequest(request('/', undefined, '2001:db8::8'), 'newsletter')).toBeNull();
    expect(await limitPublicRequest(request('/'), 'decay')).toBeNull();
    expect(counts.size).toBe(3);
    expect([...counts.keys()].join(',')).not.toContain('192.0.2.10');
  });

  it('uses the current window TTL and accepts a request after the window resets', async () => {
    mocks.eval.mockResolvedValueOnce([13, 17]).mockResolvedValueOnce([1, 60]);
    const capped = await limitPublicRequest(request(cappedDecayPath), 'decay');
    expect(capped?.status).toBe(429);
    expect(capped?.headers.get('retry-after')).toBe('17');
    expect(capped?.headers.get('cache-control')).toBe('no-store');
    expect(await limitPublicRequest(request(cappedDecayPath), 'decay')).toBeNull();
  });

  it('skips the Vercel-specific limiter in local environments', async () => {
    vi.stubEnv('VERCEL', '');
    expect(await limitPublicRequest(request('/'), 'decay')).toBeNull();
    expect(mocks.eval).not.toHaveBeenCalled();
  });

  it.each([
    () => decay(request(cappedDecayPath)),
    () => subscribe(request('/api/newsletter/subscribe', { email: 'fixture@example.invalid' })),
    () => pageViews(request('/api/page-views')),
    () => articleViews(request('/api/news/views?slug=fixture')),
    () => incrementArticleViews(request('/api/news/views', { slug: 'fixture' })),
    () => og(request('/api/og?title=Fixture')),
  ])('returns 429 from the handler before contacting any downstream service (%#)', async (call) => {
    mocks.eval.mockResolvedValue([121, 12]);
    const response = await call();
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('12');
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.incr).not.toHaveBeenCalled();
    expect(mocks.database).not.toHaveBeenCalled();
    expect(mocks.email).not.toHaveBeenCalled();
  });

  it('halts costly requests during a Redis failure and preserves the counter contract', async () => {
    mocks.eval.mockRejectedValue(new Error('Fictitious Redis outage'));
    mocks.incr.mockResolvedValue(47);
    expect((await decay(request(cappedDecayPath))).status).toBe(503);
    expect((await subscribe(request('/api/newsletter/subscribe', { email: 'fixture@example.invalid' }))).status).toBe(503);
    expect(await (await pageViews(request('/api/page-views'))).json()).toEqual({ views: 47 });
    expect(mocks.incr).toHaveBeenCalledWith('page_views:home');
    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(mocks.database).not.toHaveBeenCalled();
  });

  it('preserves legitimate Riot and counter responses within quota', async () => {
    mocks.eval.mockResolvedValue([1, 60]);
    mocks.incr.mockResolvedValue(12);
    mocks.fetch.mockImplementation(async () => Response.json([]));

    const response = await decay(request(cappedDecayPath));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ regionServer: 'na1', queueMode: 'solo', matchHistory: [] });
    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    expect(await (await pageViews(request('/api/page-views'))).json()).toEqual({ views: 12 });
  });

  it('rejects malformed input before using Redis or providers', async () => {
    expect((await decay(request(cappedDecayPath.replace('regionServer=na1', 'regionServer=unknown')))).status).toBe(400);
    expect((await decay(request(cappedDecayPath.replace('fixture-account', 'invalid%2Fidentifier')))).status).toBe(400);
    expect((await subscribe(request('/api/newsletter/subscribe', { email: 'invalid' }))).status).toBe(400);
    expect((await articleViews(request('/api/news/views?slug=invalid%2Fslug'))).status).toBe(400);
    expect((await pageViews(request('/api/page-views?slug=invalid%2Fslug'))).status).toBe(400);
    expect(mocks.eval).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
});

describe('Riot service destinations', () => {
  it.each([
    'https://example.invalid/riot/account',
    'http://na1.api.riotgames.com/fixture',
    'https://unknown.api.riotgames.com/fixture',
    'https://na1.api.riotgames.com:8443/fixture',
    'not a URL',
  ])('rejects unsupported destinations before making a request (%s)', async (url) => {
    expect(await fetchRiotApi(url)).toMatchObject({ status: 400 });
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('uses the TFT key only on the approved Riot host and handles redirects without following them', async () => {
    mocks.fetch.mockResolvedValueOnce(Response.redirect('https://fixture.example.invalid/'));
    const target = 'https://euw1.api.riotgames.com/tft/league/v1/challenger';
    expect(await fetchRiotApi(target, { product: 'tft' })).toMatchObject({ status: 502 });
    expect(mocks.fetch).toHaveBeenCalledExactlyOnceWith(target, expect.objectContaining({
      headers: expect.any(Headers),
      redirect: 'manual',
    }));
    expect(new Headers(mocks.fetch.mock.calls[0][1]?.headers).get('X-Riot-Token')).toBe('fixture-tft-key');
  });
});
