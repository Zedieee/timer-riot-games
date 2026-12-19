import { randomUUID } from 'node:crypto';

export interface ReminderRedis {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: string, options: { nx: true; ex: number }): Promise<string | null>;
  eval(script: string, keys: string[], args: string[]): Promise<unknown>;
}

const PREPARATION_LEASE_SECONDS = 300;

// Fencing with an ownership token prevents an expired request from sending
// or releasing another request's lease. SET here removes the preparation TTL.
const REPLACE_IF_OWNED = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
if ARGV[2] == '' then return redis.call('DEL', KEYS[1]) end
redis.call('SET', KEYS[1], ARGV[2])
return 1
`;

async function replaceIfOwned(redis: ReminderRedis, key: string, current: string, next: string) {
  return await redis.eval(REPLACE_IF_OWNED, [key], [current, next]) === 1;
}

export async function reserveReminderDelivery(redis: ReminderRedis, rankedYear: number) {
  const key = `newsletter:lol:ranked-close:${rankedYear}`;
  const token = `preparing:${randomUUID()}`;
  const reserved = await redis.set(key, token, { nx: true, ex: PREPARATION_LEASE_SECONDS });
  if (reserved !== 'OK') {
    const current = await redis.get<string>(key);
    if (typeof current === 'string' && current.startsWith('accepted:')) {
      return { status: 'already-accepted', broadcastId: current.slice('accepted:'.length) } as const;
    }
    if (typeof current === 'string' && current.startsWith('sending:')) {
      const broadcastId = current.slice('sending:'.length);
      return {
        status: 'confirmation-pending',
        broadcastId,
        confirm: () => replaceIfOwned(redis, key, current, `accepted:${broadcastId}`),
      } as const;
    }
    return { status: 'in-progress' } as const;
  }

  return {
    status: 'reserved',
    recordAttempt: (id: string) => replaceIfOwned(redis, key, token, `sending:${id}`),
    confirm: (id: string) => replaceIfOwned(redis, key, `sending:${id}`, `accepted:${id}`),
    release: () => replaceIfOwned(redis, key, token, ''),
  } as const;
}
