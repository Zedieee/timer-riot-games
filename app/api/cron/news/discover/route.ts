import { NextRequest, NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';
import { discoverRiotNewsCandidates } from '@/lib/news/discover';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (process.env.NEWS_CRON_ENABLED !== 'true') {
    return NextResponse.json({ success: false, status: 'disabled' });
  }

  const result = await discoverRiotNewsCandidates(5);
  return NextResponse.json({ success: true, ...result });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
