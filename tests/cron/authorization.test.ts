/// <reference types="vite/client" />

import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isCronAuthorized } from '@/lib/cron-auth';
import { syncPatchSchedules } from '@/lib/riot/sync-schedules';
import { GET as syncCalendar } from '@/app/api/cron/sync-patch-schedules/route';
import { POST as discoverNews } from '@/app/api/cron/news/discover/route';

vi.mock('@/lib/news/migrate-supabase', () => ({
  countLegacySupabaseNews: vi.fn(),
  migrateLegacySupabaseNews: vi.fn(),
}));
vi.mock('@/lib/riot/sync-schedules', () => ({
  syncPatchSchedules: vi.fn(),
}));

const secret = 'fictitious-cron-secret';
const authorization = `Bearer ${secret}`;

function cronRequest(path: string, method: string, credential?: string) {
  const headers = new Headers({ 'user-agent': 'vercel-cron/1.0' });
  if (credential) headers.set('authorization', credential);
  return new NextRequest(`https://cron.example.invalid${path}`, { method, headers });
}

type Handler = (request: NextRequest) => Promise<Response>;
const cronRoutes = import.meta.glob<{ GET?: Handler; POST?: Handler }>(
  '/app/api/cron/**/route.ts',
  { eager: true },
);
const handlers = Object.entries(cronRoutes).flatMap(([file, route]) => {
  const path = file.replace(/^\/app/, '').replace(/\/route\.ts$/, '');
  return Object.entries({ GET: route.GET, POST: route.POST })
    .flatMap(([method, handler]) => handler ? [{ path, method, handler }] : []);
});

beforeEach(() => {
  vi.stubEnv('CRON_SECRET', secret);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network disabled during cron auth tests')));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('cron authorization', () => {
  it('accepts the configured bearer secret for manual callers', () => {
    const request = new Request('https://cron.example.invalid', { headers: { authorization } });
    expect(isCronAuthorized(request)).toBe(true);
  });

  it.each([undefined, '', '   '])('denies authorization with missing or blank configuration (%j)', (value) => {
    vi.stubEnv('CRON_SECRET', value);
    expect(isCronAuthorized(cronRequest('/', 'GET', authorization))).toBe(false);
  });

  it.each(handlers)('$method $path rejects requests without valid credentials', async ({ path, method, handler }) => {
    for (const credential of [undefined, 'Bearer incorrect-fixture-secret']) {
      const response = await handler(cronRequest(path, method, credential));
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('runs the calendar sync with the configured bearer secret', async () => {
    const updatedAt = '2026-12-18T00:00:00.000Z';
    vi.mocked(syncPatchSchedules).mockResolvedValue({
      lol: { changed: false, updatedAt, season: null },
      tft: { changed: false, updatedAt, sets: 0 },
    });

    const response = await syncCalendar(cronRequest('/api/cron/sync-patch-schedules', 'GET', authorization));

    expect(response.status).toBe(200);
    expect(syncPatchSchedules).toHaveBeenCalledOnce();
  });

  it('keeps the editorial feature switch after successful authorization', async () => {
    vi.stubEnv('NEWS_CRON_ENABLED', 'false');
    const response = await discoverNews(cronRequest('/api/cron/news/discover', 'POST', authorization));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: false, status: 'disabled' });
  });
});
