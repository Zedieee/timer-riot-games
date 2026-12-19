import { createHmac } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as webhook } from '@/app/api/newsletter/resend-webhook/route';
import {
  NewsletterContactSuppressedError, reconcileNewsletterSegment, subscribeResendContact, unsubscribeResendContact,
} from '@/lib/newsletter/resend-client';
import { listActiveNewsletterEmails, recordNewsletterOptOut } from '@/lib/newsletter/subscriber-preferences';

const transport = vi.hoisted(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://db.example.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'fictitious-service-role');
  vi.stubEnv('RESEND_BASE_URL', 'https://resend.example.invalid');
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal('fetch', fetch);
  return fetch;
});

const key = Buffer.from('fictitious-webhook-secret-test-only');
const email = 'reader@example.invalid';
const happenedAt = '2026-12-17T10:00:00.000Z';
const topicId = 'season-topic';
const segmentId = 'season-segment';

function event(body: object, { changed = false, stale = false } = {}) {
  const id = 'msg_fictitious';
  const timestamp = String(Math.floor(Date.now() / 1000) - (stale ? 3600 : 0));
  const payload = JSON.stringify({ created_at: happenedAt, ...body });
  const signature = createHmac('sha256', key).update(`${id}.${timestamp}.${payload}`).digest('base64');
  return new Request('https://app.example.invalid/api/newsletter/resend-webhook', {
    method: 'POST',
    headers: { 'svix-id': id, 'svix-timestamp': timestamp, 'svix-signature': `v1,${signature}` },
    body: changed ? payload + ' ' : payload,
  });
}

beforeEach(() => {
  transport.mockReset();
  transport.mockImplementation(async () => { throw new Error('Unexpected network request'); });
  vi.stubEnv('RESEND_API_KEY', 'fake-key');
  vi.stubEnv('RESEND_WEBHOOK_SECRET', 'whsec_' + key.toString('base64'));
  vi.stubEnv('RESEND_SEGMENT_ID', segmentId);
  vi.stubEnv('RESEND_TOPIC_ID', topicId);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('verified Resend opt-outs', () => {
  it.each([{ changed: true }, { stale: true }])('rejects a changed or expired signature', async (options) => {
    const response = await webhook(event({ type: 'contact.updated', data: { email, unsubscribed: true } }, options));
    expect(response.status).toBe(400);
    expect(transport).not.toHaveBeenCalled();
  });

  it.each([
    { type: 'contact.updated', data: { email, unsubscribed: false } },
    { type: 'contact.topics.updated', data: { email, topics: [{ id: topicId, subscription: 'opt_in' }] } },
    { type: 'contact.topics.updated', data: { email, topics: [{ id: 'other', subscription: 'opt_out' }] } },
  ])('ignores provider opt-ins and opt-outs for other topics', async (body) => {
    expect((await webhook(event(body))).status).toBe(200);
    expect(transport).not.toHaveBeenCalled();
  });

  it.each([
    { type: 'contact.updated', data: { email: email.toUpperCase(), unsubscribed: true } },
    { type: 'contact.topics.updated', data: { email, topics: [{ id: topicId, subscription: 'opt_out' }] } },
  ])('applies opt-outs once and preserves newer local consent', async (body) => {
    const rows = [
      { subscribed_at: '2026-12-16T09:00:00.000Z', unsubscribed_at: null as string | null },
      { subscribed_at: '2026-12-18T09:00:00.000Z', unsubscribed_at: null as string | null },
    ];
    let updates = 0;
    transport.mockImplementation(async (url, init) => {
      const target = new URL(String(url));
      expect(target.origin + target.pathname).toBe('https://db.example.invalid/rest/v1/newsletter_subscribers');
      expect(init?.method).toBe('PATCH');
      expect(target.searchParams.get('email')).toBe(`eq.${email}`);
      expect(target.searchParams.get('unsubscribed_at')).toBe('is.null');
      expect(target.searchParams.get('or')).toBe(`(subscribed_at.is.null,subscribed_at.lte.${happenedAt})`);
      for (const row of rows) {
        if (row.unsubscribed_at === null && row.subscribed_at <= happenedAt) {
          row.unsubscribed_at = JSON.parse(String(init?.body)).unsubscribed_at;
          updates++;
        }
      }
      return new Response(null, { status: 204 });
    });
    expect((await webhook(event(body))).status).toBe(200);
    expect((await webhook(event(body))).status).toBe(200);
    expect(updates).toBe(1);
    expect(rows.map((row) => row.unsubscribed_at)).toEqual([happenedAt, null]);
  });

  it('returns a retryable error when Supabase cannot store the opt-out', async () => {
    transport.mockResolvedValue(Response.json({ code: 'test-failure' }, { status: 400 }));
    expect((await webhook(event({ type: 'contact.updated', data: { email, unsubscribed: true } }))).status).toBe(503);
  });
});

describe('Resend audience reconciliation', () => {
  it('prunes stale members, retries local opt-outs, and never writes an opt-in', async () => {
    const base = 'https://resend.example.invalid';
    const requested: { method: string; path: string; body: unknown }[] = [];
    transport.mockImplementation(async (url, init) => {
      const target = new URL(String(url));
      expect(target.origin).toBe(base);
      requested.push({ method: init?.method ?? 'GET', path: target.pathname, body: init?.body ? JSON.parse(String(init.body)) : null });
      if (target.pathname === `/segments/${segmentId}/contacts`) {
        const next = target.searchParams.get('after');
        return Response.json(next
          ? { has_more: false, data: [{ id: 'unknown', email: 'unknown@example.invalid', unsubscribed: false }] }
          : { has_more: true, data: [
              { id: 'keep', email, unsubscribed: false },
              { id: 'resend-opt-out', email: 'global@example.invalid', unsubscribed: true },
              { id: 'page-one-end', email: 'local@example.invalid', unsubscribed: false },
            ] });
      }
      if (init?.method === 'PATCH' || init?.method === 'DELETE') return Response.json({});
      throw new Error('Unexpected request');
    });
    const recordOptOut = vi.fn().mockResolvedValue(undefined);
    expect(await reconcileNewsletterSegment({
      recordOptOut,
      listActiveEmails: async () => [email, 'global@example.invalid'],
      getSubscriberState: async (address) => address === 'local@example.invalid' ? 'opted-out' : 'missing',
    })).toEqual({ eligible: 1, removed: 3 });
    expect(recordOptOut).toHaveBeenCalledWith('global@example.invalid', expect.any(String));
    expect(requested.filter(({ method }) => method === 'PATCH')).toEqual([{
      method: 'PATCH', path: '/contacts/local@example.invalid/topics',
      body: [{ id: topicId, subscription: 'opt_out' }],
    }]);
    expect(requested.filter(({ method }) => method === 'DELETE')).toHaveLength(3);
    expect(requested.some(({ method }) => method === 'POST')).toBe(false);
  });

  it('fails closed if a stale address cannot be removed', async () => {
    transport.mockResolvedValueOnce(Response.json({
      has_more: false, data: [{ id: 'stale', email, unsubscribed: false }],
    })).mockResolvedValueOnce(Response.json({ message: 'fixture error' }, { status: 500 }));
    await expect(reconcileNewsletterSegment({
      listActiveEmails: async () => [], getSubscriberState: async () => 'missing',
      recordOptOut: async () => {},
    })).rejects.toThrow('Unable to remove');
  });

  it('keeps a contact whose signup completed after the active-list snapshot', async () => {
    transport.mockResolvedValueOnce(Response.json({
      has_more: false, data: [{ id: 'recent', email, unsubscribed: false }],
    }));
    expect(await reconcileNewsletterSegment({
      listActiveEmails: async () => [], getSubscriberState: async () => 'active',
      recordOptOut: async () => {},
    })).toEqual({ eligible: 1, removed: 0 });
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('preserves account-wide opt-outs during explicit topic signup', async () => {
    transport.mockResolvedValueOnce(Response.json({ id: 'fixture', email, unsubscribed: true }));
    await expect(subscribeResendContact(email)).rejects.toBeInstanceOf(NewsletterContactSuppressedError);
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('opts into only the configured topic on explicit signup', async () => {
    transport.mockResolvedValueOnce(Response.json({ id: 'fixture', email, unsubscribed: false }));
    transport.mockResolvedValueOnce(Response.json({ id: 'fixture' }));
    transport.mockResolvedValueOnce(Response.json({ id: 'fixture' }));
    await subscribeResendContact(email);
    expect(JSON.parse(String(transport.mock.calls[2][1]?.body))).toEqual([{ id: topicId, subscription: 'opt_in' }]);
    expect(transport.mock.calls.map(([, init]) => init?.method)).toEqual(['GET', 'POST', 'PATCH']);
  });

  it('does not broaden a failed topic opt-out to the whole account', async () => {
    transport.mockResolvedValueOnce(Response.json({ message: 'fixture error' }, { status: 500 }));
    await expect(unsubscribeResendContact(email)).rejects.toThrow('Unable to apply opt-out');
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('propagates the global opt-out with no configured topic', async () => {
    vi.stubEnv('RESEND_TOPIC_ID', '');
    transport.mockResolvedValueOnce(Response.json({ id: 'fixture' }));
    await unsubscribeResendContact(email);
    expect(JSON.parse(String(transport.mock.calls[0][1]?.body))).toEqual({ unsubscribed: true });
  });

  it('reads all pages of active subscribers and records opt-outs with the admin client', async () => {
    transport.mockResolvedValueOnce(Response.json([{ email }]))
      .mockResolvedValueOnce(Response.json([{ email: 'second@example.invalid' }]))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await listActiveNewsletterEmails()).toEqual([email, 'second@example.invalid']);
    expect(new URL(String(transport.mock.calls[1][0])).searchParams.get('email')).toBe(`gt.${email}`);
    await recordNewsletterOptOut(email, happenedAt);
    expect(new Headers(transport.mock.calls[3][1]?.headers).get('authorization')).toBe('Bearer fictitious-service-role');
  });
});
