/** Vercel Cron and manual callers authenticate with the configured bearer secret. */
export function isCronAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret?.trim()) return false;
  return request.headers.get('authorization') === `Bearer ${cronSecret}`;
}
