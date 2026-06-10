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
    const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 5), 1), 20);
    const clearSeen = searchParams.get('clearSeen') === 'true';

    let legacySeenKeyCleared = 0;
    if (clearSeen) {
      legacySeenKeyCleared = await clearLegacySeenKey();
    }

    const supabaseTotal = await countLegacySupabaseNews();
    const migration = await migrateLegacySupabaseNews(limit);
    const queue = await getQueueStats();

    return NextResponse.json({
      success: true,
      legacySeenKeyCleared: legacySeenKeyCleared > 0,
      supabaseTotal,
      ...migration,
      queue,
      hint:
        migration.migrated > 0
          ? 'Wait ~30s between calls. Use limit=5. Do not run while browsing the site.'
          : migration.skipped > 0
            ? 'Batch had only already-migrated rows — call again to continue'
            : 'Migration complete',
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
