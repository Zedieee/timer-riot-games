import { createReminderRedisFixture } from '../fixtures/reminder-redis';
import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as syncSchedules } from '@/app/api/cron/sync-patch-schedules/route';
import { GET as getSeason } from '@/app/api/season-end/route';
import { GET as checkNewsletter } from '@/app/api/cron/newsletter-check/route';
import { POST as sendReminder } from '@/app/api/newsletter/send-reminder/route';
import { getRedisClient } from '@/app/api/lib/redis';
import { fetchSupportArticle } from '@/lib/riot/cortana-client';
import { fetchLolSeasonFromWiki } from '@/lib/riot/wiki-annual-cycle';
import { fetchTftSetNames } from '@/lib/riot/tft-set-names';
import { listActiveNewsletterEmails } from '@/lib/newsletter/subscriber-preferences';
import { createSeasonReminderDraft, sendSeasonReminderBroadcast, reconcileNewsletterSegment } from '@/lib/newsletter/resend-client';
import EuwPage, { generateMetadata as getEuwMetadata } from '@/app/(site)/lol-season-end-euw/page';
import EmbedPage from '@/app/embed/page';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { fetchSanity } from '@/lib/sanity/client';
import { absoluteUrl } from '@/lib/seo/site';
import nextConfig from '../../next.config.js';

vi.mock('@/app/api/lib/redis', () => ({ getRedisClient: vi.fn() }));
vi.mock('@/lib/riot/cortana-client', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/riot/cortana-client')>(),
  fetchSupportArticle: vi.fn(),
}));
vi.mock('@/lib/riot/wiki-annual-cycle', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/riot/wiki-annual-cycle')>(),
  fetchLolSeasonFromWiki: vi.fn(),
}));
vi.mock('@/lib/riot/tft-set-names', () => ({ fetchTftSetNames: vi.fn() }));
vi.mock('@/lib/newsletter/subscriber-preferences', () => ({
  listActiveNewsletterEmails: vi.fn(), getNewsletterSubscriberState: vi.fn(), recordNewsletterOptOut: vi.fn(),
}));
vi.mock('@/lib/newsletter/resend-client', () => ({
  createSeasonReminderDraft: vi.fn(),
  sendSeasonReminderBroadcast: vi.fn(),
  sendSeasonReminderTestEmail: vi.fn(),
  reconcileNewsletterSegment: vi.fn(),
}));
vi.mock('@/lib/newsletter/unsubscribe-token', () => ({ buildUnsubscribeUrl: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/AdSense', () => ({ default: () => null }));
vi.mock('@/sanity/env', () => ({ isSanityConfigured: () => true }));
vi.mock('@/lib/sanity/client', () => ({ fetchSanity: vi.fn() }));

const site = 'https://tracker.example.test';
const end = '2027-01-07T07:59:59.000Z';
const oldEnd = '2027-01-08T08:00:00.000Z';
const season = {
  startDate: '2026-01-08T08:00:00.000Z',
  endDate: oldEnd,
  seasonName: 'Test Ranked 2026',
  splits: [{
    splitNumber: 3, splitName: 'Test final split',
    startDate: '2026-07-29T07:00:00.000Z', endDate: oldEnd,
  }],
};
const memory = new Map<string, unknown>();
const set = vi.fn(async (key: string, value: string) => { memory.set(key, value); });
let campaignRedis: ReturnType<typeof createReminderRedisFixture>;
const redis = {
  get: async (key: string) => key.startsWith('newsletter:') ? campaignRedis.get(key) : memory.get(key) ?? null,
  set: (key: string, value: string, options: { nx: true; ex: number }) =>
    key.startsWith('newsletter:') ? campaignRedis.set(key, value, options) : set(key, value),
  eval: (script: string, keys: string[], args: string[]) => campaignRedis.eval(script, keys, args),
} as unknown as Awaited<ReturnType<typeof getRedisClient>>;
const localDispatch = vi.fn<typeof fetch>();
const auth = { authorization: 'Bearer fictitious-cron-secret' };

function runSync() {
  return syncSchedules(new NextRequest(site + '/api/cron/sync-patch-schedules', { headers: auth }));
}

function runReminder() {
  return checkNewsletter(new Request(site + '/api/cron/newsletter-check', { headers: auth }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-30T09:00:00Z'));
  vi.clearAllMocks();
  memory.clear();
  campaignRedis = createReminderRedisFixture();
  memory.set('lol_season_name', season.seasonName);
  memory.set('lol_season_start', season.startDate);
  memory.set('lol_season_end', season.endDate);
  memory.set('lol_season_splits', season.splits);
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test');
  vi.stubEnv('NEXT_PUBLIC_BASE_URL', site);
  vi.stubEnv('CRON_SECRET', 'fictitious-cron-secret');
  vi.stubEnv('NEWSLETTER_SECRET', 'fictitious-newsletter-secret');
  vi.mocked(getRedisClient).mockResolvedValue(redis);
  vi.mocked(fetchLolSeasonFromWiki).mockResolvedValue({
    year: 2026, season, sourceUrl: 'https://wiki.example.test/ranked-2026',
  });
  vi.mocked(fetchSupportArticle).mockResolvedValue({
    title: 'Local TFT fixture',
    content: readFileSync(new URL('../fixtures/tft-patch-schedule.html', import.meta.url), 'utf8'),
    updatedAt: '2026-12-18T00:00:00Z',
  });
  vi.mocked(fetchTftSetNames).mockResolvedValue({ 16: 'Fictitious TFT set' });
  vi.mocked(fetchSanity).mockResolvedValue([{ slug: 'fixture-article', publishedAt: '2026-12-18' }]);
  vi.mocked(listActiveNewsletterEmails).mockResolvedValue(['subscriber@example.test']);
  vi.mocked(reconcileNewsletterSegment).mockImplementation(async ({ listActiveEmails }) => ({
    eligible: (await listActiveEmails()).length, removed: 0,
  }));
  vi.mocked(createSeasonReminderDraft).mockResolvedValue({ broadcastId: 'fictitious-campaign' });
  vi.mocked(sendSeasonReminderBroadcast).mockResolvedValue(undefined);
  localDispatch.mockImplementation(async (input, init) => {
    if (input !== site + '/api/newsletter/send-reminder') throw new Error('Unexpected network request');
    return sendReminder(new Request(input, init));
  });
  vi.stubGlobal('fetch', localDispatch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Ranked 2026 release integration', () => {
  it('publishes the same corrected data through sync, JSON API, HTML, embed and reminder', async () => {
    expect(await (await runSync()).json()).toMatchObject({
      lol: { changed: true, source: 'official', endDate: end, splits: 1 },
      tft: { changed: true, sets: 4 },
    });
    expect(JSON.parse(String(memory.get('tft_sets')))[0]).toMatchObject({
      name: 'Fictitious TFT set', end: '2026-04-15T07:00:00.000Z',
    });
    expect(await (await getSeason()).json()).toEqual({
      ...season, endDate: end, splits: [{ ...season.splits[0], endDate: end }],
    });
    expect(await (await runReminder()).json()).toMatchObject({ seasonEndDate: end, daysRemaining: 7 });
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledExactlyOnceWith('fictitious-campaign');
    expect(createSeasonReminderDraft).toHaveBeenCalledWith(expect.objectContaining({
      subject: 'Ranked 2026 ends January 6, 2027 (server local date)',
      previewText: expect.stringContaining('Master+ rankings lock 15 minutes earlier.'),
    }));

    vi.setSystemTime(new Date('2027-01-07T06:30:00Z'));
    const metadata = await getEuwMetadata();
    const html = renderToStaticMarkup(await EuwPage());
    expect(metadata.description).toContain('ended on Wednesday, 6 January 2027 at 23:59 GMT');
    expect(html).toContain(metadata.description);
    expect(html).toContain('Ranked 2026 has ended');
    const embed = renderToStaticMarkup(await EmbedPage({
      searchParams: Promise.resolve({ split: '3', transparent: '1' }),
    }));
    expect(embed).toContain('background: transparent !important');
    expect(embed).not.toContain('Split 3 ended');
    expect((await (await runReminder()).json()).reason).toBe('cutoff-started');
    expect(localDispatch).toHaveBeenCalledOnce();
  });

  it('preserves the manual lock through the real sync and suppresses a discrepant reminder', async () => {
    memory.set('lol_season_manual_lock', '1');
    expect(await (await runSync()).json()).toMatchObject({
      lol: { changed: false, skippedDueToManualLock: true }, tft: { changed: true },
    });
    expect(await (await getSeason()).json()).toEqual(season);
    expect(await (await runReminder()).json()).toMatchObject({
      mode: 'skipped', reason: 'unverified-cutoff',
    });
    expect(localDispatch).not.toHaveBeenCalled();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });

  it.each([
    ['2026-12-30T09:00:00Z', oldEnd, 'cutoff-mismatch'],
    ['2026-12-31T08:00:00Z', end, 'outside-reminder-window'],
  ])('skips direct sends at %s with deadline %s', async (now, expectedSeasonEndDate, reason) => {
    vi.setSystemTime(new Date(now));
    const response = await sendReminder(new Request(site + '/api/newsletter/send-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: 'fictitious-newsletter-secret', expectedSeasonEndDate }),
    }));
    expect(await response.json()).toMatchObject({ mode: 'skipped', reason });
    expect(listActiveNewsletterEmails).not.toHaveBeenCalled();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });

  it('keeps the ranked route in the sitemap, the embed out and both legacy redirects intact', async () => {
    const urls = (await sitemap()).map(({ url }) => url);
    expect(urls).toEqual(expect.arrayContaining([
      '/lol-season-end', '/lol-ranked-reset', '/lol-season-end-na', '/lol-season-end-lan',
      '/lol-season-end-euw', '/lol-split-3-end', '/tft-set-end', '/news/fixture-article',
    ].map(absoluteUrl)));
    expect(urls).not.toContain(absoluteUrl('/embed'));
    expect(robots().rules).toEqual(expect.arrayContaining([
      expect.objectContaining({ userAgent: '*', disallow: expect.arrayContaining(['/embed']) }),
    ]));
    expect(await nextConfig.redirects?.()).toEqual(expect.arrayContaining([
      { source: '/tools/decay-tracker', destination: '/lol-decay-calculator', permanent: true },
      { source: '/tools/games-calculator', destination: '/tools/rank-calculator', permanent: true },
    ]));
    expect(localDispatch).not.toHaveBeenCalled();
  });
});
