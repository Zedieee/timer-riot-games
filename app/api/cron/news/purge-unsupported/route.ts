import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '@/app/api/lib/redis';
import { getQueueStats } from '@/lib/news/queue';
import { getUnsupportedNewsReason, isRiotGlobalHubNewsUrl } from '@/lib/news/url-policy';

export const runtime = 'nodejs';

const FAILED_KEY = 'news:failed:urls';
const PENDING_KEY = 'news:pending:urls';
const QUEUE_KEY = 'news:queue';

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
}

function shouldPurge(url: string): boolean {
  return Boolean(getUnsupportedNewsReason(url) || isRiotGlobalHubNewsUrl(url));
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const redis = await getRedisClient();
    let removedFromFailed = 0;
    let removedFromQueue = 0;
    let removedFromPending = 0;

    const failed = await redis.smembers(FAILED_KEY);
    for (const url of failed || []) {
      if (shouldPurge(url)) {
        await redis.srem(FAILED_KEY, url);
        removedFromFailed += 1;
      }
    }

    const rawQueue = await redis.lrange(QUEUE_KEY, 0, -1);
    const kept: unknown[] = [];
    for (const raw of rawQueue || []) {
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const url = parsed?.sourceUrl as string | undefined;
        if (url && shouldPurge(url)) {
          await redis.srem(PENDING_KEY, url);
          removedFromQueue += 1;
        } else {
          kept.push(raw);
        }
      } catch {
        kept.push(raw);
      }
    }

    if (kept.length !== (rawQueue?.length || 0)) {
      await redis.del(QUEUE_KEY);
      if (kept.length > 0) {
        await redis.rpush(QUEUE_KEY, ...kept);
      }
    }

    const pending = await redis.smembers(PENDING_KEY);
    for (const url of pending || []) {
      if (shouldPurge(url)) {
        await redis.srem(PENDING_KEY, url);
        removedFromPending += 1;
      }
    }

    const queue = await getQueueStats();

    return NextResponse.json({
      success: true,
      removedFromFailed,
      removedFromQueue,
      removedFromPending,
      queue,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Purge failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
