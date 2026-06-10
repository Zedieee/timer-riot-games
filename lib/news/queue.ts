import { getRedisClient } from '@/app/api/lib/redis';
import { sourceUrlExists } from '@/lib/sanity/write-client';
import { isSanityConfigured } from '@/sanity/env';
import { normalizeSourceUrl } from './discover';
import type { NewsCandidate, QueueItem } from './types';

const QUEUE_KEY = 'news:queue';
const SEEN_KEY = 'news:seen:urls';

async function isSourceAlreadyKnown(sourceUrl: string): Promise<boolean> {
  const normalized = normalizeSourceUrl(sourceUrl);
  const redis = await getRedisClient();
  const inRedis = await redis.sismember(SEEN_KEY, normalized);
  if (inRedis) return true;

  if (isSanityConfigured()) {
    try {
      const inSanity = await sourceUrlExists(normalized);
      if (inSanity) {
        await redis.sadd(SEEN_KEY, normalized);
        return true;
      }
    } catch (error) {
      console.warn('Sanity dedup check failed, falling back to Redis only:', error);
    }
  }

  return false;
}

export async function enqueueCandidates(candidates: NewsCandidate[]): Promise<number> {
  const redis = await getRedisClient();
  let added = 0;

  for (const candidate of candidates) {
    const sourceUrl = normalizeSourceUrl(candidate.sourceUrl);
    if (await isSourceAlreadyKnown(sourceUrl)) continue;

    const item: QueueItem = {
      ...candidate,
      sourceUrl,
      enqueuedAt: new Date().toISOString(),
    };

    await redis.rpush(QUEUE_KEY, JSON.stringify(item));
    await redis.sadd(SEEN_KEY, sourceUrl);
    added += 1;
  }

  return added;
}

export async function dequeueArticles(count: number): Promise<QueueItem[]> {
  const redis = await getRedisClient();
  const items: QueueItem[] = [];

  for (let i = 0; i < count; i += 1) {
    const raw = await redis.lpop<string>(QUEUE_KEY);
    if (!raw) break;

    try {
      items.push(JSON.parse(raw) as QueueItem);
    } catch {
      console.warn('Skipping invalid queue item');
    }
  }

  return items;
}

export async function getQueueLength(): Promise<number> {
  const redis = await getRedisClient();
  return redis.llen(QUEUE_KEY);
}

export async function markSourceSeen(sourceUrl: string): Promise<void> {
  const redis = await getRedisClient();
  await redis.sadd(SEEN_KEY, normalizeSourceUrl(sourceUrl));
}
