import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as updateSeason } from '@/app/api/update-season/route';
import { POST as updateSeasonWithAi } from '@/app/api/ai-update-season/route';
import { POST as sendReminder } from '@/app/api/newsletter/send-reminder/route';
import { POST as shareArticle } from '@/app/api/social/auto-share/route';
import { GET as testSocial } from '@/app/api/social/test/route';

const mocks = vi.hoisted(() => ({
  getRedisClient: vi.fn(),
  writeLolSeasonToRedis: vi.fn(),
  getSeasonData: vi.fn(),
  getSupabaseAdmin: vi.fn(),
  sendSeasonReminderTestEmail: vi.fn(),
  syncContactsToSegment: vi.fn(),
  sendSeasonReminderBroadcast: vi.fn(),
  tweet: vi.fn(),
  me: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('@/app/api/lib/redis', () => ({ getRedisClient: mocks.getRedisClient }));
vi.mock('@/lib/riot/season-redis', () => ({ writeLolSeasonToRedis: mocks.writeLolSeasonToRedis }));
vi.mock('@/app/api/lib/getSeasonData', () => ({ getSeasonData: mocks.getSeasonData }));
vi.mock('@/lib/supabase-admin', () => ({ getSupabaseAdmin: mocks.getSupabaseAdmin }));
vi.mock('@/lib/newsletter/resend-client', () => ({
  sendSeasonReminderTestEmail: mocks.sendSeasonReminderTestEmail,
  sendSeasonReminderBroadcast: mocks.sendSeasonReminderBroadcast,
  syncContactsToSegment: mocks.syncContactsToSegment,
}));
vi.mock('twitter-api-v2', () => ({
  TwitterApi: class {
    v2 = { tweet: mocks.tweet, me: mocks.me };
  },
}));

const updateSecret = 'fixture-update-secret';
const newsletterSecret = 'fixture-newsletter-secret';
const cronSecret = 'fixture-cron-secret';
const providerSecret = 'fixture-perplexity-key';
const season = {
  seasonName: 'Fixture season',
  startDate: '2099-01-01T00:00:00.000Z',
  endDate: '2099-12-31T00:00:00.000Z',
};
const article = { title: 'Fixture article', slug: 'fixture', category: 'riot' };

const endpoints = [
  { handler: updateSeason, method: 'POST', env: 'UPDATE_API_KEY', body: season },
  { handler: updateSeasonWithAi, method: 'POST', env: 'UPDATE_API_KEY', body: {} },
  { handler: sendReminder, method: 'POST', env: 'NEWSLETTER_SECRET', body: {} },
  { handler: shareArticle, method: 'POST', env: 'CRON_SECRET', body: article },
  { handler: testSocial, method: 'GET', env: 'CRON_SECRET', body: undefined },
] as const;

function request(method: string, body?: object, secret?: string) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (secret) headers.set('authorization', `Bearer ${secret}`);
  return new NextRequest('https://admin.example.invalid', {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv('UPDATE_API_KEY', updateSecret);
  vi.stubEnv('NEWSLETTER_SECRET', newsletterSecret);
  vi.stubEnv('CRON_SECRET', cronSecret);
  vi.stubEnv('PERPLEXITY_API_KEY', providerSecret);
  vi.stubEnv('NEWSLETTER_TEST_EMAILS', 'test@example.invalid');
  for (const setting of ['TWITTER_API_KEY', 'TWITTER_API_SECRET', 'TWITTER_ACCESS_TOKEN', 'TWITTER_ACCESS_TOKEN_SECRET']) {
    vi.stubEnv(setting, 'fixture-social-provider-credential');
  }
  mocks.fetch.mockRejectedValue(new Error('Network disabled during authorization tests'));
  vi.stubGlobal('fetch', mocks.fetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('administrative route authorization', () => {
  it.each(endpoints)('$method $handler rejects missing or incorrect credentials', async ({ handler, method, body }) => {
    for (const credential of [undefined, 'incorrect-fixture-secret']) {
      const response = await handler(request(method, body, credential));
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
    }
    for (const mock of Object.values(mocks)) expect(mock).not.toHaveBeenCalled();
  });

  it.each(endpoints)('$method $handler fails closed with blank or missing $env', async ({ handler, method, env, body }) => {
    for (const value of [undefined, '', '   ']) {
      vi.stubEnv(env, value);
      const response = await handler(request(method, body));
      expect(response.status).toBe(401);
    }
    for (const mock of Object.values(mocks)) expect(mock).not.toHaveBeenCalled();
  });

  it('keeps existing update-season JSON clients and rejects a conflicting bearer credential', async () => {
    const body = { ...season, apiKey: updateSecret };
    expect((await updateSeason(request('POST', body, cronSecret))).status).toBe(401);
    expect(mocks.writeLolSeasonToRedis).not.toHaveBeenCalled();

    expect((await updateSeason(request('POST', body))).status).toBe(200);
    expect(mocks.writeLolSeasonToRedis).toHaveBeenCalledWith(undefined, expect.objectContaining(season));
  });

  it('uses the update key for authorization and sends only the provider key to Perplexity', async () => {
    expect((await updateSeasonWithAi(request('POST', { apiKey: providerSecret }))).status).toBe(401);
    expect(mocks.fetch).not.toHaveBeenCalled();

    mocks.fetch.mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify(season) } }],
    }));
    const response = await updateSeasonWithAi(request('POST', {}, updateSecret));

    expect(response.status).toBe(200);
    expect(mocks.fetch).toHaveBeenCalledWith('https://api.perplexity.ai/chat/completions', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: `Bearer ${providerSecret}` }),
    }));
    expect(mocks.writeLolSeasonToRedis).toHaveBeenCalledOnce();
  });

  it('returns a generic provider error with no upstream body', async () => {
    mocks.fetch.mockResolvedValueOnce(new Response('fixture upstream private diagnostic', { status: 401 }));
    const response = await updateSeasonWithAi(request('POST', { apiKey: updateSecret }));

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'Season lookup provider failed' });
    expect(mocks.writeLolSeasonToRedis).not.toHaveBeenCalled();
  });

  it('preserves the newsletter JSON credential and never broadcasts for a test email', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T09:00:00Z'));
    mocks.getSeasonData.mockResolvedValueOnce({
      ...season, startDate: '2026-01-08T08:00:00.000Z', endDate: '2027-01-07T07:59:59.000Z',
    });
    mocks.sendSeasonReminderTestEmail.mockResolvedValueOnce({ emailId: 'fixture-email' });
    const response = await sendReminder(request('POST', { secret: newsletterSecret, testEmail: 'test@example.invalid' }));

    expect(response.status).toBe(200);
    expect(mocks.sendSeasonReminderTestEmail).toHaveBeenCalledOnce();
    expect(mocks.sendSeasonReminderBroadcast).not.toHaveBeenCalled();
    expect(mocks.getSupabaseAdmin).not.toHaveBeenCalled();
  });

  it('allows social operations with the configured internal bearer secret', async () => {
    mocks.tweet.mockResolvedValueOnce({ data: { id: 'fixture-post' } });
    mocks.me.mockResolvedValueOnce({ data: { id: 'fixture-user', name: 'Fixture', username: 'fixture' } });
    expect((await shareArticle(request('POST', article, cronSecret))).status).toBe(200);
    expect((await testSocial(request('GET', undefined, cronSecret))).status).toBe(200);
    expect(mocks.tweet).toHaveBeenCalledOnce();
    expect(mocks.me).toHaveBeenCalledOnce();
  });
});
