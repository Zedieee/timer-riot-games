import { NextRequest, NextResponse } from 'next/server';
import { getQueueStats, requeueFailedArticles } from '@/lib/news/queue';

export const runtime = 'nodejs';

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 20), 1), 50);

    const { requeued, skipped } = await requeueFailedArticles(limit);
    const queue = await getQueueStats();

    return NextResponse.json({
      success: true,
      requeued,
      skipped,
      queue,
      hint: 'Run /api/cron/news/run to process requeued articles',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Requeue failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
