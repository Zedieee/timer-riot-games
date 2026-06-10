import { NextRequest, NextResponse } from 'next/server';
import { processNewsCandidate } from '@/lib/news/process-article';
import type { NewsCandidate } from '@/lib/news/types';

export const runtime = 'nodejs';
export const maxDuration = 300;

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (process.env.NEWS_CRON_ENABLED !== 'true') {
    return NextResponse.json({ success: false, status: 'disabled' });
  }

  const candidate = (await request.json()) as NewsCandidate;
  const result = await processNewsCandidate(candidate);
  return NextResponse.json(result);
}
