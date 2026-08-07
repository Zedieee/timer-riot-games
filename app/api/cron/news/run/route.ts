import { NextRequest, NextResponse } from 'next/server';
import {
  discoverPerplexityNewsCandidates,
  discoverRiotNewsCandidates,
} from '@/lib/news/discover';
import {
  clearLegacySeenKey,
  dequeueArticles,
  getLastPerplexityRun,
  getQueueStats,
  logNewsFailure,
  markSourceFailed,
  MAX_QUEUE_ATTEMPTS,
  requeueItem,
  saveLastCronRun,
  setLastPerplexityRun,
} from '@/lib/news/queue';
import { processNewsCandidate } from '@/lib/news/process-article';
import { isCronAuthorized } from '@/lib/cron-auth';
import { isNewsPerplexityEnabled } from '@/lib/news/perplexity-enabled';

export const runtime = 'nodejs';
export const maxDuration = 300;

const MAX_ARTICLES_PER_RUN = Math.min(
  Math.max(Number(process.env.NEWS_MAX_ARTICLES_PER_RUN ?? 3), 1),
  5
);

/** Run Perplexity discovery at most once per this many hours (default 12). */
const PERPLEXITY_INTERVAL_HOURS = Math.max(
  Number(process.env.NEWS_PERPLEXITY_INTERVAL_HOURS ?? 12),
  1
);

async function handleCronRun(options: { forcePerplexity?: boolean } = {}) {
  if (process.env.NEWS_CRON_ENABLED !== 'true') {
    return NextResponse.json({
      success: false,
      status: 'disabled',
      message: 'News cron disabled via NEWS_CRON_ENABLED (set to "true" to enable)',
    });
  }

  const legacyCleared = await clearLegacySeenKey();

  const utcHour = new Date().getUTCHours();
  const perplexityEnabled = isNewsPerplexityEnabled();

  const lastPerplexityRun = await getLastPerplexityRun();
  const hoursSincePerplexity = (Date.now() - lastPerplexityRun) / (1000 * 60 * 60);
  const runPerplexity =
    perplexityEnabled &&
    (Boolean(options.forcePerplexity) ||
      hoursSincePerplexity >= PERPLEXITY_INTERVAL_HOURS);

  const riotDiscovery = await discoverRiotNewsCandidates(8);

  let perplexityDiscovery: Awaited<ReturnType<typeof discoverPerplexityNewsCandidates>> | null =
    null;
  if (runPerplexity) {
    perplexityDiscovery = await discoverPerplexityNewsCandidates();
    await setLastPerplexityRun();
  } else if (!perplexityEnabled) {
    console.log(
      '⏭️ Perplexity news discovery disabled (set NEWS_PERPLEXITY_ENABLED=true to re-enable)'
    );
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
      requeued:
        !result.success &&
        !result.permanent &&
        (item.attempts ?? 0) + 1 < MAX_QUEUE_ATTEMPTS,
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
    perplexityEnabled,
    perplexityRun: runPerplexity,
    hoursSincePerplexity: Number(hoursSincePerplexity.toFixed(1)),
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
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const forcePerplexity = searchParams.get('perplexity') === 'true';
    return await handleCronRun({ forcePerplexity });
  } catch (error) {
    console.error('News cron error:', error);
    return NextResponse.json(
      {
        error: 'News cron failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
