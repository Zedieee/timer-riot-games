import { NextRequest, NextResponse } from 'next/server';
import { countLegacySupabaseNews, migrateLegacySupabaseNews } from '@/lib/news/migrate-supabase';
import { clearLegacySeenKey, getQueueStats } from '@/lib/news/queue';

export const runtime = 'nodejs';
export const maxDuration = 300;

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  return authHeader === `Bearer ${cronSecret}`;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (process.env.NEWS_CRON_ENABLED !== 'true') {
    return NextResponse.json({ success: false, status: 'disabled' });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 15), 1), 50);
    const clearSeen = searchParams.get('clearSeen') === 'true';

    let legacySeenKeyCleared = 0;
    if (clearSeen) {
      legacySeenKeyCleared = await clearLegacySeenKey();
    }

    const remaining = await countLegacySupabaseNews();
    const migration = await migrateLegacySupabaseNews(limit);
    const queue = await getQueueStats();

    return NextResponse.json({
      success: true,
      legacySeenKeyCleared: legacySeenKeyCleared > 0,
      remainingInSupabase: remaining,
      ...migration,
      queue,
      hint:
        migration.migrated + migration.skipped < remaining
          ? 'Call again to migrate more batches'
          : 'Migration batch complete',
    });
  } catch (error) {
    console.error('Legacy migration error:', error);
    return NextResponse.json(
      { error: 'Migration failed', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
