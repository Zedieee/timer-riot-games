import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as subscribe } from '@/app/api/newsletter/subscribe/route';
import { POST as unsubscribe } from '@/app/api/newsletter/unsubscribe/route';
import { createUnsubscribeToken } from '@/lib/newsletter/unsubscribe-token';
import { subscribeResendContact, unsubscribeResendContact } from '@/lib/newsletter/resend-client';

// The admin module reads configuration at import time. Exercise the real SDK
// against an intercepted transport with no external database or mail service.
const transport = vi.hoisted(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://newsletter.example.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-admin');
  vi.stubEnv('NEWSLETTER_SECRET', 'test-signing-key');
  const request = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', request);
  return request;
});

vi.mock('@/lib/public-rate-limit', () => ({ limitPublicRequest: async () => null }));

vi.mock('@/lib/newsletter/resend-client', () => ({
  NewsletterContactSuppressedError: class extends Error {},
  subscribeResendContact: vi.fn(),
  unsubscribeResendContact: vi.fn(),
}));

const email = 'subscriber@example.invalid';

function post(body: Record<string, string>) {
  return new Request('https://example.invalid/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-visitor' },
    body: JSON.stringify(body),
  });
}

function expectAdminCalls(methods: string[]) {
  expect(transport.mock.calls.map(([, init]) => init?.method)).toEqual(methods);
  for (const [url, init] of transport.mock.calls) {
    const target = new URL(String(url));
    expect(target.origin).toBe('https://newsletter.example.invalid');
    expect(target.pathname).toBe('/rest/v1/newsletter_subscribers');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-admin');
    if (init?.method !== 'POST') {
      expect(target.searchParams.get('email')).toBe(`eq.${email}`);
    }
  }
}

describe('newsletter subscriber access through server routes', () => {
  beforeEach(() => vi.resetAllMocks());
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('subscribes a normalized address through the admin client', async () => {
    transport.mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(Response.json([{ email }]));
    const response = await subscribe(post({ email: ` ${email.toUpperCase()} ` }));
    expect(response.status).toBe(200);
    expectAdminCalls(['GET', 'POST', 'GET']);
    expect(JSON.parse(String(transport.mock.calls[1][1]?.body))).toMatchObject([{ email }]);
    expect(subscribeResendContact).toHaveBeenCalledWith(email);
  });

  it('reactivates an existing address without inserting another row', async () => {
    transport.mockResolvedValueOnce(Response.json([{ email, unsubscribed_at: '2026-01-01' }]))
      .mockResolvedValueOnce(Response.json([{ email }]))
      .mockResolvedValueOnce(Response.json([{ email }]));
    expect((await subscribe(post({ email }))).status).toBe(200);
    expectAdminCalls(['GET', 'PATCH', 'GET']);
    expect(JSON.parse(String(transport.mock.calls[1][1]?.body))).toMatchObject({ unsubscribed_at: null });
  });

  it('soft-unsubscribes only the address in a valid signed link', async () => {
    transport.mockResolvedValueOnce(Response.json([{ email, unsubscribed_at: null }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const response = await unsubscribe(post({ email, token: createUnsubscribeToken(email) }));
    expect(response.status).toBe(200);
    expectAdminCalls(['GET', 'PATCH']);
    const update = JSON.parse(String(transport.mock.calls[1][1]?.body));
    expect(update).toEqual({ unsubscribed_at: expect.any(String) });
    expect(unsubscribeResendContact).toHaveBeenCalledWith(email);
  });

  it('rejects a token for another address before accessing subscribers', async () => {
    const token = createUnsubscribeToken('other@example.invalid');
    expect((await unsubscribe(post({ email, token }))).status).toBe(403);
    expect(transport).not.toHaveBeenCalled();
    expect(unsubscribeResendContact).not.toHaveBeenCalled();
  });

  it('keeps a stored opt-out and retries propagation without another database update', async () => {
    const request = () => post({ email, token: createUnsubscribeToken(email) });
    transport.mockResolvedValueOnce(Response.json([{ email, unsubscribed_at: null }]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json([{ email, unsubscribed_at: '2026-12-18T00:00:00Z' }]));
    vi.mocked(unsubscribeResendContact).mockRejectedValueOnce(new Error('Fictitious Resend outage'));
    expect((await unsubscribe(request())).status).toBe(503);
    expect((await unsubscribe(request())).status).toBe(200);
    expectAdminCalls(['GET', 'PATCH', 'GET']);
    expect(unsubscribeResendContact).toHaveBeenCalledTimes(2);
  });
});
