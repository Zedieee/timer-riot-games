import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firstUrl = 'https://na1.api.riotgames.com/fixture/one';
const secondUrl = 'https://na1.api.riotgames.com/fixture/two';

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_API_RIOT_API_KEY', 'fixture-lol');
  vi.stubEnv('NEXT_API_RIOT_API_KEY_TFT', 'fixture-tft');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Riot requests', () => {
  it('coalesces in-flight requests and caches successful lookups by product', async () => {
    vi.useFakeTimers();
    const network = vi.fn(async () => Response.json({ sample: 123 }));
    vi.stubGlobal('fetch', network);
    const { fetchRiotApi } = await import('@/app/services/fetchRiotApi');
    const opts = { cacheSeconds: 15 };
    await Promise.all([fetchRiotApi(firstUrl, opts), fetchRiotApi(firstUrl, opts)]);
    await expect(fetchRiotApi(firstUrl, opts)).resolves.toEqual({ sample: 123 });
    expect(network).toHaveBeenCalledTimes(1);
    await fetchRiotApi(firstUrl, { ...opts, product: 'tft' });
    expect(network).toHaveBeenCalledTimes(2);
    vi.setSystemTime(Date.now() + 15_001);
    await fetchRiotApi(firstUrl, opts);
    expect(network).toHaveBeenCalledTimes(3);
  });

  it('honors Retry-After per product and host without repeating a limited request', async () => {
    vi.useFakeTimers();
    const network = vi.fn(async () => Response.json({ sample: 123 }));
    network.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '12' } }));
    vi.stubGlobal('fetch', network);
    const { fetchRiotApi } = await import('@/app/services/fetchRiotApi');
    await expect(fetchRiotApi(firstUrl)).resolves.toMatchObject({ status: 429, retryAfter: 12 });
    await expect(fetchRiotApi(secondUrl)).resolves.toMatchObject({ status: 429 });
    expect(network).toHaveBeenCalledTimes(1);
    await fetchRiotApi(firstUrl, { product: 'tft' });
    vi.setSystemTime(Date.now() + 12_001);
    await fetchRiotApi(secondUrl);
    expect(network).toHaveBeenCalledTimes(3);
  });

  it('bounds concurrent calls per product and releases a slot on errors', async () => {
    const pending: Array<(value: Response) => void> = [];
    const network = vi.fn(() => new Promise<Response>((resolve) => pending.push(resolve)));
    vi.stubGlobal('fetch', network);
    const { fetchRiotApi } = await import('@/app/services/fetchRiotApi');
    const requests = Array.from({ length: 8 }, (_, id) => fetchRiotApi(`${firstUrl}/${id}`));
    expect(network).toHaveBeenCalledTimes(6);
    pending.splice(0).forEach((resolve) => resolve(new Response(null, { status: 503 })));
    await vi.waitFor(() => expect(network).toHaveBeenCalledTimes(8));
    pending.splice(0).forEach((resolve) => resolve(Response.json({ sample: 123 })));
    await Promise.all(requests);
  });
});
