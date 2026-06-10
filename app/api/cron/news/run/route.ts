import { NextRequest, NextResponse } from 'next/server';
import {
  discoverPerplexityNewsCandidates,
  discoverRiotNewsCandidates,
} from '@/lib/news/discover';
import {
  clearLegacySeenKey,
  dequeueArticles,
  getQueueStats,
  logNewsFailure,
  markSourceFailed,
  MAX_QUEUE_ATTEMPTS,
  requeueItem,
  saveLastCronRun,
} from '@/lib/news/queue';
import { processNewsCandidate } from '@/lib/news/process-article';

export const runtime = 'nodejs';
export const maxDuration = 300;

const MAX_ARTICLES_PER_RUN = Math.min(
  Math.max(Number(process.env.NEWS_MAX_ARTICLES_PER_RUN ?? 2), 1),
  3
);

const PERPLEXITY_DISCOVERY_UTC_HOUR = Number(process.env.NEWS_PERPLEXITY_UTC_HOUR ?? 14);

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const isVercelCron = request.headers.get('user-agent')?.includes('vercel-cron');

  if (isVercelCron) return true;
  if (!cronSecret) return false;
  return authHeader === `Bearer ${cronSecret}`;
}

async function handleCronRun() {
  if (process.env.NEWS_CRON_ENABLED !== 'true') {
    return NextResponse.json({
      success: false,
      status: 'disabled',
      message: 'News cron disabled via NEWS_CRON_ENABLED (set to "true" to enable)',
    });
  }

  const legacyCleared = await clearLegacySeenKey();

  const utcHour = new Date().getUTCHours();
  const runPerplexity = utcHour === PERPLEXITY_DISCOVERY_UTC_HOUR;

  const riotDiscovery = await discoverRiotNewsCandidates(5);

  let perplexityDiscovery: Awaited<ReturnType<typeof discoverPerplexityNewsCandidates>> | null = null;
  if (runPerplexity) {
    perplexityDiscovery = await discoverPerplexityNewsCandidates();
  }

  const queueItems = await dequeueArticles(MAX_ARTICLES_PER_RUN);
  const results = [];

  for (const item of queueItems) {
    const result = await processNewsCandidate(item);

    if (!result.success) {
      const attempts = (item.attempts ?? 0) + 1;
      const shouldRetry = !result.permanent && attempts < MAX_QUEUE_ATTEMPTS;

      if (shouldRetry) {
        await requeueItem({ ...item, attempts });
        console.warn(
          `Requeued (${attempts}/${MAX_QUEUE_ATTEMPTS}): ${item.sourceUrl} — ${result.reason}`
        );
      } else {
        await markSourceFailed(item.sourceUrl, result.reason);
      }

      if (result.reason) {
        await logNewsFailure(item.sourceUrl, result.reason);
      }
    }

    results.push({
      sourceUrl: item.sourceUrl,
      title: item.title,
      attempts: item.attempts ?? 0,
      requeued: !result.success && !result.permanent && (item.attempts ?? 0) + 1 < MAX_QUEUE_ATTEMPTS,
      ...result,
    });
  }

  const stats = await getQueueStats();

  const responseBody = {
    success: true,
    schedule: 'hourly',
    utcHour,
    legacySeenKeyCleared: legacyCleared > 0,
    riotDiscovered: riotDiscovery.candidates.length,
    riotEnqueued: riotDiscovery.enqueued,
    perplexityRun: runPerplexity,
    perplexityDiscovered: perplexityDiscovery?.candidates.length ?? 0,
    perplexityEnqueued: perplexityDiscovery?.enqueued ?? 0,
    processed: results.length,
    published: results.filter((item) => item.success).length,
    skipped: results.filter((item) => !item.success).length,
    requeued: results.filter((item) => item.requeued).length,
    ...stats,
    results,
  };

  await saveLastCronRun(responseBody);

  return NextResponse.json(responseBody);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    return await handleCronRun();
  } catch (error) {
    console.error('News cron error:', error);
    return NextResponse.json(
      { error: 'News cron failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
