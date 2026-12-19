import { NextResponse } from 'next/server';
import { getRedisClient } from '@/app/api/lib/redis';

const policies = {
  decay: { limit: 12, seconds: 60, requireRedis: true },
  newsletter: { limit: 5, seconds: 600, requireRedis: true },
  pageViews: { limit: 60, seconds: 60, requireRedis: false },
  articleViews: { limit: 120, seconds: 60, requireRedis: false },
  og: { limit: 120, seconds: 60, requireRedis: false },
} as const;

// The increment and expiry belong to the same Redis operation.
const countRequest = `
local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if ttl < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {count, ttl}
`;

export async function limitPublicRequest(request: Request, endpoint: keyof typeof policies) {
  // Vercel supplies this header. Outside Vercel the request headers are not trusted.
  if (process.env.VERCEL !== '1') return null;

  const policy = policies[endpoint];
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() || 'unknown';

  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
    const identity = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const redis = await getRedisClient();
    const [count, ttl] = await redis.eval<number[], [number, number]>(
      countRequest,
      [`rate-limit:${endpoint}:${identity}`],
      [policy.seconds],
    );

    if (count <= policy.limit) return null;
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(Math.max(1, ttl)), 'Cache-Control': 'no-store' } },
    );
  } catch {
    console.warn('[rate-limit] Redis unavailable', endpoint);
    if (!policy.requireRedis) return null;
    return NextResponse.json(
      { error: 'Service temporarily unavailable. Please try again later.' },
      { status: 503, headers: { 'Retry-After': '30', 'Cache-Control': 'no-store' } },
    );
  }
}
