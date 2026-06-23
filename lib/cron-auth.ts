import type { NextRequest } from 'next/server';

/** Authorize Vercel Cron (user-agent) or manual calls with CRON_SECRET. */
export function isCronAuthorized(request: NextRequest | Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  const isVercelCron = request.headers.get('user-agent')?.includes('vercel-cron');

  if (isVercelCron) return true;
  if (!cronSecret) return false;
  return authHeader === `Bearer ${cronSecret}`;
}
