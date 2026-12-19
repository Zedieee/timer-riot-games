import type { ReminderRedis } from '@/lib/newsletter/reminder-delivery';

export function createReminderRedisFixture(): ReminderRedis {
  const storage = new Map<string, { value: string; expiresAt?: number }>();

  function read(key: string) {
    const entry = storage.get(key);
    if (entry?.expiresAt !== undefined && Date.now() >= entry.expiresAt) {
      storage.delete(key);
      return null;
    }
    return entry?.value ?? null;
  }

  return {
    async get<T = unknown>(key: string) {
      return read(key) as T | null;
    },
    async set(key, value, options) {
      if (read(key) !== null) return null;
      storage.set(key, { value, expiresAt: Date.now() + options.ex * 1000 });
      return 'OK';
    },
    // Mirrors the single atomic compare-and-replace used by the delivery ledger.
    async eval(_script, [key], [expected, next]) {
      if (read(key) !== expected) return 0;
      if (next === '') storage.delete(key);
      else storage.set(key, { value: next });
      return 1;
    },
  };
}
