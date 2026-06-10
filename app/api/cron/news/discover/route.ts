import { NextRequest, NextResponse } from 'next/server';
import { discoverRiotNewsCandidates } from '@/lib/news/discover';

export const runtime = 'nodejs';
export const maxDuration = 120;

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const isVercelCron = request.headers.get('user-agent')?.includes('vercel-cron');

  if (isVercelCron) return true;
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

  const result = await discoverRiotNewsCandidates(5);
  return NextResponse.json({ success: true, ...result });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
