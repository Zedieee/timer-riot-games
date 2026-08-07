/**
 * Opt-in flag for Perplexity-based news discovery.
 * Default OFF — set NEWS_PERPLEXITY_ENABLED=true in Vercel when credits are available again.
 * Riot discovery + DeepSeek rewrite keep running independently.
 */
export function isNewsPerplexityEnabled(): boolean {
  return process.env.NEWS_PERPLEXITY_ENABLED === 'true';
}
