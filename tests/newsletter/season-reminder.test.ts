import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import type { ReminderRedis } from '@/lib/newsletter/reminder-delivery';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createReminderRedisFixture } from '../fixtures/reminder-redis';
import { getRedisClient } from '@/app/api/lib/redis';
import { GET } from '@/app/api/cron/newsletter-check/route';
import { POST } from '@/app/api/newsletter/send-reminder/route';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import { listActiveNewsletterEmails } from '@/lib/newsletter/subscriber-preferences';
import {
  createSeasonReminderDraft, isSeasonReminderBroadcastAccepted,
  sendSeasonReminderBroadcast, sendSeasonReminderTestEmail, reconcileNewsletterSegment,
} from '@/lib/newsletter/resend-client';
import { getSeasonReminder } from '@/lib/newsletter/season-reminder';

vi.mock('@/app/api/lib/redis', () => ({ getRedisClient: vi.fn() }));
vi.mock('@/app/api/lib/getSeasonData', () => ({ getSeasonData: vi.fn() }));
vi.mock('@/lib/newsletter/subscriber-preferences', () => ({
  listActiveNewsletterEmails: vi.fn(), getNewsletterSubscriberState: vi.fn(), recordNewsletterOptOut: vi.fn(),
}));
vi.mock('@/lib/newsletter/resend-client', () => ({
  createSeasonReminderDraft: vi.fn(),
  isSeasonReminderBroadcastAccepted: vi.fn(),
  sendSeasonReminderBroadcast: vi.fn(),
  sendSeasonReminderTestEmail: vi.fn(),
  reconcileNewsletterSegment: vi.fn(),
}));
vi.mock('@/lib/newsletter/unsubscribe-token', () => ({
  buildUnsubscribeUrl: () => 'https://example.test/unsubscribe',
}));

const site = 'https://timer.example.test';
const season = {
  startDate: '2026-01-08T08:00:00Z',
  endDate: '2027-01-07T07:59:59.000Z',
  seasonName: 'Fictitious LoL season',
};
const secret = 'fake-reminder-secret';
const mockFetch = vi.fn<typeof fetch>();
let redis: ReminderRedis;
let expirePreparationLease: (() => void) | undefined;
let cleanupRedis: (() => void) | undefined;
const campaignKey = 'newsletter:lol:ranked-close:2026';

function useIsolatedRedis(socket: string): ReminderRedis {
  const prefix = `fixture:${randomUUID()}:`;
  function cli(...command: string[]) {
    return JSON.parse(execFileSync('redis-cli', ['-s', socket, '--json', ...command], { encoding: 'utf8' }));
  }
  expect(cli('PING')).toBe('PONG');
  expirePreparationLease = () => {
    const key = prefix + campaignKey;
    expect(cli('TTL', key)).toBeGreaterThan(0);
    expect(cli('PEXPIREAT', key, '1')).toBe(1);
  };
  cleanupRedis = () => { cli('DEL', prefix + campaignKey); };
  return {
    async get<T>(key: string) { return cli('GET', prefix + key) as T | null; },
    async set(key, value, { ex }) { return cli('SET', prefix + key, value, 'NX', 'EX', String(ex)); },
    async eval(script, keys, args) {
      return cli('EVAL', script, String(keys.length), ...keys.map((key) => prefix + key), ...args);
    },
  };
}

function cron(query = '') {
  return GET(new Request(site + '/api/cron/newsletter-check' + query, {
    headers: { authorization: 'Bearer fake-cron-secret' },
  }));
}

function send(input: Record<string, unknown> = {}) {
  return POST(new Request(site + '/api/newsletter/send-reminder', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret, ...input }),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-30T09:00:00Z'));
  vi.stubEnv('NEXT_PUBLIC_BASE_URL', site);
  vi.stubEnv('CRON_SECRET', 'fake-cron-secret');
  vi.stubEnv('NEWSLETTER_SECRET', secret);
  vi.stubEnv('NEWSLETTER_TEST_EMAILS', 'preview@example.test');
  const socket = process.env.NEWSLETTER_FIXTURE_REDIS_SOCKET;
  redis = socket ? useIsolatedRedis(socket) : createReminderRedisFixture();
  vi.mocked(getRedisClient).mockResolvedValue(redis as Awaited<ReturnType<typeof getRedisClient>>);
  vi.mocked(getSeasonData).mockResolvedValue(season);
  vi.mocked(listActiveNewsletterEmails).mockResolvedValue(['subscriber@example.test']);
  vi.mocked(reconcileNewsletterSegment).mockImplementation(async ({ listActiveEmails }) => ({
    eligible: (await listActiveEmails()).length, removed: 0,
  }));
  vi.mocked(createSeasonReminderDraft).mockResolvedValue({ broadcastId: 'fake-campaign' });
  vi.mocked(sendSeasonReminderBroadcast).mockResolvedValue(undefined);
  vi.mocked(isSeasonReminderBroadcastAccepted).mockResolvedValue(false);
  vi.mocked(sendSeasonReminderTestEmail).mockResolvedValue({ emailId: 'fake-test-email' });

  // The sole fetch dispatches to the local handler in memory. Any other URL fails.
  mockFetch.mockImplementation(async (input, init) => {
    if (input !== site + '/api/newsletter/send-reminder') throw new Error('Unexpected network request');
    return POST(new Request(input, init));
  });
  vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
  cleanupRedis?.();
  cleanupRedis = undefined;
  expirePreparationLease = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Ranked 2026 closing reminder', () => {
  it('runs the simulated campaign on December 30 and uses January 6 in all copy', async () => {
    const response = await cron();
    expect(await response.json()).toMatchObject({ success: true, daysRemaining: 7, matchedDay: 7 });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(listActiveNewsletterEmails).toHaveBeenCalledOnce();
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledTimes(1);
    const [message] = vi.mocked(createSeasonReminderDraft).mock.calls[0];
    expect(message.subject).toBe('Ranked 2026 ends January 6, 2027 (server local date)');
    expect(message.previewText).toContain('January 6, 2027 at 11:59 PM server local time');
    expect(message.previewText).toContain('Master+ rankings lock 15 minutes earlier.');
    expect(message.html).toContain(message.previewText);
    expect(message.html).toContain('11:59 PM in your server’s local time');
    expect(message.html).toContain('RESEND_UNSUBSCRIBE_URL');
    expect(message.html).not.toContain('January 7, 2027');
  });

  it.each([
    ['2026-12-07T09:00:00Z'], ['2026-12-23T09:00:00Z'], ['2026-12-29T09:00:00Z'],
    ['2026-12-31T09:00:00Z'], ['2027-01-03T09:00:00Z'], ['2027-01-05T09:00:00Z'],
  ])('skips the cron outside the approved window (%s)', async (time) => {
    vi.setSystemTime(new Date(time));
    const response = await cron('?force=true');
    expect(await response.json()).toMatchObject({ mode: 'skipped', reason: 'outside-reminder-window' });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });

  it('accounts for the start and end of December 30 on the NA calendar', () => {
    for (const [time, inSendWindow] of [
      ['2026-12-30T07:59:59.999Z', false], ['2026-12-30T08:00:00.000Z', true],
      ['2026-12-31T07:59:59.999Z', true], ['2026-12-31T08:00:00.000Z', false],
    ] as const) {
      expect(getSeasonReminder(season, new Date(time))).toMatchObject({ status: 'ready', inSendWindow });
    }
  });

  it.each([
    ['2027-01-06T23:44:00Z'], ['2027-01-07T06:30:00Z'], ['2027-01-07T08:00:00Z'],
  ])('skips both automatic and preview delivery once a supported cutoff starts (%s)', async (time) => {
    vi.setSystemTime(new Date(time));
    expect(await (await cron('?force=true')).json()).toMatchObject({ reason: 'cutoff-started' });
    expect(await (await send({ testEmail: 'preview@example.test', daysRemaining: 7 })).json())
      .toMatchObject({ reason: 'cutoff-started' });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(listActiveNewsletterEmails).not.toHaveBeenCalled();
    expect(sendSeasonReminderTestEmail).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...season, endDate: '2027-01-08T08:00:00Z' }],
    [{ ...season, endDate: 'invalid' }],
    [{ ...season, startDate: '2027-01-08T08:00:00Z', endDate: '2028-01-07T08:00:00Z' }],
  ])('skips an unverified, expired-year or mismatched calendar', async (storedSeason) => {
    vi.mocked(getSeasonData).mockResolvedValue(storedSeason);
    expect(await (await cron()).json()).toMatchObject({ reason: 'unverified-cutoff' });
    expect(await (await send()).json()).toMatchObject({ reason: 'unverified-cutoff' });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(listActiveNewsletterEmails).not.toHaveBeenCalled();
  });

  it('ignores legacy days overrides and sends a simulated preview only to its test address', async () => {
    vi.setSystemTime(new Date('2026-12-29T09:00:00Z'));
    expect(await (await send({ daysRemaining: 1 })).json()).toMatchObject({ mode: 'skipped' });
    expect(await (await send({ testEmail: 'preview@example.test', daysRemaining: 1 })).json())
      .toMatchObject({ mode: 'test', stats: { daysRemaining: 8 } });
    expect(sendSeasonReminderTestEmail).toHaveBeenCalledWith(expect.objectContaining({
      email: 'preview@example.test', subject: '[TEST] Ranked 2026 ends January 6, 2027 (server local date)',
      html: expect.stringContaining('https://example.test/unsubscribe'),
    }));
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
    expect(listActiveNewsletterEmails).not.toHaveBeenCalled();
    expect(getRedisClient).not.toHaveBeenCalled();
  });

  it('skips when the date supplied by the cron disagrees with the verified cutoff', async () => {
    expect(await (await send({ expectedSeasonEndDate: '2027-01-08T08:00:00Z' })).json())
      .toMatchObject({ reason: 'cutoff-mismatch' });
    expect(listActiveNewsletterEmails).not.toHaveBeenCalled();
  });

  it('rechecks the calendar window after preparing the subscriber list', async () => {
    vi.mocked(reconcileNewsletterSegment).mockImplementation(async () => {
      vi.setSystemTime(new Date('2026-12-31T08:00:00Z'));
      return { eligible: 1, removed: 0 };
    });
    expect(await (await cron()).json()).toMatchObject({ mode: 'skipped', reason: 'outside-reminder-window' });
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });
});

describe('persistent campaign deduplication', () => {
  it('returns the accepted broadcast on a later cron or direct retry', async () => {
    expect((await cron()).ok).toBe(true);
    expect(await (await cron()).json()).toMatchObject({
      mode: 'skipped', reason: 'already-accepted', broadcastId: 'fake-campaign',
    });
    expect(await (await send()).json()).toMatchObject({ reason: 'already-accepted' });
    expect(await redis.get(campaignKey)).toBe('accepted:fake-campaign');
    expect(createSeasonReminderDraft).toHaveBeenCalledOnce();
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledExactlyOnceWith('fake-campaign');
    expect(reconcileNewsletterSegment).toHaveBeenCalledOnce();
  });

  it('prepares and sends only once when two requests run concurrently', async () => {
    const results = await Promise.all([send(), send()]);
    const bodies = await Promise.all(results.map((result) => result.json()));
    expect(bodies).toEqual(expect.arrayContaining([
      expect.objectContaining({ mode: 'production' }),
      expect.objectContaining({ mode: 'skipped', reason: 'in-progress' }),
    ]));
    expect(createSeasonReminderDraft).toHaveBeenCalledOnce();
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledOnce();
  });

  it('releases the lease on a draft failure so the next attempt can send', async () => {
    vi.mocked(createSeasonReminderDraft).mockRejectedValueOnce(new Error('Fictitious draft failure'));
    expect((await send()).status).toBe(500);
    expect(await redis.get(campaignKey)).toBeNull();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();

    expect(await (await send()).json()).toMatchObject({ mode: 'production' });
    expect(createSeasonReminderDraft).toHaveBeenCalledTimes(2);
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledOnce();
  });

  it('never redispatches after an ambiguous timeout and confirms the same broadcast on retry', async () => {
    vi.mocked(sendSeasonReminderBroadcast).mockRejectedValueOnce(new Error('Fictitious timeout after dispatch'));
    expect((await send()).status).toBe(500);
    expect(await redis.get(campaignKey)).toBe('sending:fake-campaign');
    expect(await (await send()).json()).toMatchObject({
      reason: 'confirmation-pending', broadcastId: 'fake-campaign',
    });
    vi.mocked(isSeasonReminderBroadcastAccepted).mockResolvedValueOnce(true);
    expect(await (await send()).json()).toMatchObject({ reason: 'already-accepted' });
    expect(isSeasonReminderBroadcastAccepted).toHaveBeenCalledWith('fake-campaign');
    expect(await redis.get(campaignKey)).toBe('accepted:fake-campaign');
    expect(createSeasonReminderDraft).toHaveBeenCalledOnce();
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledOnce();
  });

  it('preserves the attempt if the final Redis write fails after Resend accepts it', async () => {
    const actualEval = redis.eval.bind(redis);
    vi.spyOn(redis, 'eval').mockImplementation((script, keys, args) => {
      if (args[1].startsWith('accepted:')) return Promise.reject(new Error('Fictitious Redis failure'));
      return actualEval(script, keys, args);
    });
    expect((await send()).status).toBe(500);
    expect(await redis.get(campaignKey)).toBe('sending:fake-campaign');
    vi.mocked(redis.eval).mockRestore();
    vi.mocked(isSeasonReminderBroadcastAccepted).mockResolvedValueOnce(true);
    expect(await (await send()).json()).toMatchObject({ reason: 'already-accepted' });
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledOnce();
    expect(await redis.get(campaignKey)).toBe('accepted:fake-campaign');
  });

  it('fences an expired worker while another request claims and sends the campaign', async () => {
    vi.mocked(createSeasonReminderDraft).mockImplementationOnce(async () => {
      expirePreparationLease?.();
      vi.setSystemTime(new Date('2026-12-30T09:06:00Z'));
      expect(await (await send()).json()).toMatchObject({ mode: 'production' });
      return { broadcastId: 'abandoned-fictitious-draft' };
    });
    expect(await (await send()).json()).toMatchObject({ reason: 'preparation-expired' });
    expect(sendSeasonReminderBroadcast).toHaveBeenCalledExactlyOnceWith('fake-campaign');
    expect(await redis.get(campaignKey)).toBe('accepted:fake-campaign');
  });

  it('fails closed when Redis is unavailable', async () => {
    vi.mocked(getRedisClient).mockRejectedValueOnce(new Error('Fictitious Redis outage'));
    expect((await send()).status).toBe(500);
    expect(reconcileNewsletterSegment).not.toHaveBeenCalled();
    expect(createSeasonReminderDraft).not.toHaveBeenCalled();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });

  it('cannot create a campaign if segment synchronization throws', async () => {
    vi.mocked(reconcileNewsletterSegment).mockRejectedValueOnce(new Error('Fictitious segment sync failure'));
    expect((await send()).status).toBe(500);
    expect(await redis.get(campaignKey)).toBeNull();
    expect(createSeasonReminderDraft).not.toHaveBeenCalled();
    expect(sendSeasonReminderBroadcast).not.toHaveBeenCalled();
  });
});
