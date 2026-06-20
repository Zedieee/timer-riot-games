import { getRedisClient } from '@/app/api/lib/redis';
import { sourceUrlExists } from '@/lib/sanity/write-client';
import { isSanityConfigured } from '@/sanity/env';
import { normalizeSourceUrl } from './discover';
import { getUnsupportedNewsReason } from './url-policy';
import { isPrewrittenCandidate, type NewsCandidate, type QueueItem } from './types';

const QUEUE_KEY = 'news:queue';
const LAST_RUN_KEY = 'news:last-run';
const FAILURES_KEY = 'news:failures:log';
const PENDING_KEY = 'news:pending:urls';
/** URLs successfully published to Sanity */
const PUBLISHED_KEY = 'news:published:urls';
/** URLs that failed permanently after max retries */
const FAILED_KEY = 'news:failed:urls';
/** @deprecated legacy key — cleared on sync */
const LEGACY_SEEN_KEY = 'news:seen:urls';
/** Timestamp (ms) of the last Perplexity discovery run */
const PERPLEXITY_LAST_RUN_KEY = 'news:perplexity:last-run';

export const MAX_QUEUE_ATTEMPTS = 3;

export async function getLastPerplexityRun(): Promise<number> {
  const redis = await getRedisClient();
  const value = await redis.get<number | string>(PERPLEXITY_LAST_RUN_KEY);
  if (value === null || value === undefined) return 0;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

export async function setLastPerplexityRun(timestamp = Date.now()): Promise<void> {
  const redis = await getRedisClient();
  await redis.set(PERPLEXITY_LAST_RUN_KEY, timestamp);
}

function parseQueueItem(raw: unknown): QueueItem | null {
  if (!raw) return null;

  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as QueueItem;
    } catch {
      return null;
    }
  }

  if (typeof raw === 'object') {
    return raw as QueueItem;
  }

  return null;
}

async function isSourceAlreadyPublished(sourceUrl: string): Promise<boolean> {
  const normalized = normalizeSourceUrl(sourceUrl);
  const redis = await getRedisClient();

  if (await redis.sismember(PUBLISHED_KEY, normalized)) return true;
  if (await redis.sismember(FAILED_KEY, normalized)) return true;

  if (isSanityConfigured()) {
    try {
      if (await sourceUrlExists(normalized)) {
        await redis.sadd(PUBLISHED_KEY, normalized);
        return true;
      }
    } catch (error) {
      console.warn('Sanity dedup check failed:', error);
    }
  }

  return false;
}

/** Drop legacy seen set so URLs blocked by the old bug can be enqueued again */
export async function clearLegacySeenKey(): Promise<number> {
  const redis = await getRedisClient();
  return redis.del(LEGACY_SEEN_KEY);
}

export async function enqueueCandidates(candidates: NewsCandidate[]): Promise<number> {
  const redis = await getRedisClient();
  let added = 0;

  for (const candidate of candidates) {
    const sourceUrl = normalizeSourceUrl(candidate.sourceUrl);
    // Prewritten (Perplexity) items carry their own content, so tweet/social URLs are allowed.
    if (!isPrewrittenCandidate(candidate) && getUnsupportedNewsReason(sourceUrl)) continue;
    if (await isSourceAlreadyPublished(sourceUrl)) continue;
    if (await redis.sismember(PENDING_KEY, sourceUrl)) continue;

    const item: QueueItem = {
      ...candidate,
      sourceUrl,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
    };

    await redis.rpush(QUEUE_KEY, item);
    await redis.sadd(PENDING_KEY, sourceUrl);
    added += 1;
  }

  return added;
}

export async function dequeueArticles(count: number): Promise<QueueItem[]> {
  const redis = await getRedisClient();
  const items: QueueItem[] = [];
  let scanned = 0;
  const maxScans = Math.max(count * 10, 20);

  while (items.length < count && scanned < maxScans) {
    scanned += 1;
    const raw = await redis.lpop(QUEUE_KEY);
    const parsed = parseQueueItem(raw);
    if (!parsed) break;

    const normalized = normalizeSourceUrl(parsed.sourceUrl);

    // Prewritten (Perplexity) items are never scraped, so social/video URLs are allowed.
    if (!isPrewrittenCandidate(parsed)) {
      const unsupported = getUnsupportedNewsReason(normalized);
      if (unsupported) {
        await redis.srem(PENDING_KEY, normalized);
        await redis.sadd(FAILED_KEY, normalized);
        continue;
      }
    }

    if (await isSourceAlreadyPublished(normalized)) {
      await redis.srem(PENDING_KEY, normalized);
      continue;
    }

    items.push({ ...parsed, sourceUrl: normalized });
  }

  return items;
}

export async function requeueItem(item: QueueItem): Promise<void> {
  const redis = await getRedisClient();
  await redis.rpush(QUEUE_KEY, item);
}

export async function logNewsFailure(sourceUrl: string, reason: string): Promise<void> {
  const redis = await getRedisClient();
  await redis.lpush(
    FAILURES_KEY,
    JSON.stringify({
      sourceUrl: normalizeSourceUrl(sourceUrl),
      reason,
      at: new Date().toISOString(),
    })
  );
  await redis.ltrim(FAILURES_KEY, 0, 49);
}

export async function saveLastCronRun(payload: Record<string, unknown>): Promise<void> {
  const redis = await getRedisClient();
  await redis.set(LAST_RUN_KEY, JSON.stringify({ ...payload, savedAt: new Date().toISOString() }), {
    ex: 60 * 60 * 48,
  });
}

export async function markSourcePublished(sourceUrl: string): Promise<void> {
  const redis = await getRedisClient();
  const normalized = normalizeSourceUrl(sourceUrl);
  await redis.sadd(PUBLISHED_KEY, normalized);
  await redis.srem(PENDING_KEY, normalized);
}

export async function markSourceFailed(sourceUrl: string, reason?: string): Promise<void> {
  const redis = await getRedisClient();
  const normalized = normalizeSourceUrl(sourceUrl);
  await redis.sadd(FAILED_KEY, normalized);
  await redis.srem(PENDING_KEY, normalized);
  if (reason) {
    console.warn(`Permanently skipping ${normalized}: ${reason}`);
  }
}

export async function getQueueLength(): Promise<number> {
  const redis = await getRedisClient();
  return redis.llen(QUEUE_KEY);
}

export async function getQueueStats(): Promise<{
  queueLength: number;
  publishedCount: number;
  failedCount: number;
  pendingCount: number;
}> {
  const redis = await getRedisClient();
  const [queueLength, publishedCount, failedCount, pendingCount] = await Promise.all([
    redis.llen(QUEUE_KEY),
    redis.scard(PUBLISHED_KEY),
    redis.scard(FAILED_KEY),
    redis.scard(PENDING_KEY),
  ]);
  return { queueLength, publishedCount, failedCount, pendingCount };
}

/** Move URLs from the failed set back into the queue for another processing attempt. */
export async function requeueFailedArticles(limit = 20): Promise<{ requeued: number; skipped: number }> {
  const redis = await getRedisClient();
  const failedUrls = await redis.srandmember(FAILED_KEY, limit);

  if (!failedUrls) return { requeued: 0, skipped: 0 };

  const urls = Array.isArray(failedUrls) ? failedUrls : [failedUrls];
  let requeued = 0;
  let skipped = 0;

  for (const sourceUrl of urls) {
    if (getUnsupportedNewsReason(sourceUrl)) {
      await redis.srem(FAILED_KEY, sourceUrl);
      skipped += 1;
      continue;
    }

    if (await isSourceAlreadyPublished(sourceUrl)) {
      await redis.srem(FAILED_KEY, sourceUrl);
      skipped += 1;
      continue;
    }

    await redis.srem(FAILED_KEY, sourceUrl);
    await redis.srem(PENDING_KEY, sourceUrl);

    const item: QueueItem = {
      title: 'Retry failed article',
      summary: sourceUrl,
      sourceUrl,
      sourceName: 'Retry',
      category: 'riot',
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
    };

    await redis.rpush(QUEUE_KEY, item);
    requeued += 1;
  }

  return { requeued, skipped };
}
