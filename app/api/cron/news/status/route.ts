import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '@/app/api/lib/redis';
import { getLastPerplexityRun, getQueueStats } from '@/lib/news/queue';
import { isNewsPerplexityEnabled } from '@/lib/news/perplexity-enabled';
import { isSanityConfigured } from '@/sanity/env';

export const runtime = 'nodejs';

const LAST_RUN_KEY = 'news:last-run';
const FAILURES_KEY = 'news:failures:log';

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const redis = await getRedisClient();
    const [queue, lastRunRaw, failuresRaw, lastPerplexityRun] = await Promise.all([
      getQueueStats(),
      redis.get<string>(LAST_RUN_KEY),
      redis.lrange<string>(FAILURES_KEY, 0, 9),
      getLastPerplexityRun(),
    ]);

    let lastRun: unknown = null;
    if (lastRunRaw) {
      try {
        lastRun = JSON.parse(lastRunRaw);
      } catch {
        lastRun = lastRunRaw;
      }
    }

    const failures = (failuresRaw || []).map((entry) => {
      try {
        return JSON.parse(entry);
      } catch {
        return { raw: entry };
      }
    });

    return NextResponse.json({
      success: true,
      newsCronEnabled: process.env.NEWS_CRON_ENABLED === 'true',
      newsPerplexityEnabled: isNewsPerplexityEnabled(),
      maxArticlesPerRun: Number(process.env.NEWS_MAX_ARTICLES_PER_RUN ?? 2),
      config: {
        sanity: isSanityConfigured(),
        sanityWriteToken: Boolean(process.env.SANITY_API_WRITE_TOKEN),
        deepseek: Boolean(process.env.DEEPSEEK_API_KEY),
        perplexityKeyPresent: Boolean(process.env.PERPLEXITY_API_KEY),
        perplexityDiscoveryEnabled: isNewsPerplexityEnabled(),
        cloudinary: Boolean(
          process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET
        ),
        redis: Boolean(
          (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) ||
            (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
        ),
      },
      queue,
      perplexity: {
        enabled: isNewsPerplexityEnabled(),
        lastRunAt: lastPerplexityRun ? new Date(lastPerplexityRun).toISOString() : null,
        hoursSince: lastPerplexityRun
          ? Number(((Date.now() - lastPerplexityRun) / (1000 * 60 * 60)).toFixed(1))
          : null,
        hint: isNewsPerplexityEnabled()
          ? undefined
          : 'Perplexity discovery is OFF. Set NEWS_PERPLEXITY_ENABLED=true when credits are available again.',
      },
      lastRun,
      recentFailures: failures,
      hint:
        queue.queueLength > 0 && queue.publishedCount === 0
          ? 'Queue has items but nothing published yet — check recentFailures and config.deepseek'
          : undefined,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Status check failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
