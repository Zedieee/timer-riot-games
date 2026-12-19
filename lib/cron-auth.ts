import { isServerAuthorized } from '@/lib/server-auth';

/** Vercel Cron and manual callers authenticate with the configured bearer secret. */
export function isCronAuthorized(request: Request): boolean {
  return isServerAuthorized(request, process.env.CRON_SECRET);
}
