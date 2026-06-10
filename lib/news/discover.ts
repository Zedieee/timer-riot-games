import { discoverAllPerplexityArticles } from './perplexity-discovery';
import { discoverRiotCandidates } from './riot-sources';
import { enqueueCandidates } from './queue';
import type { NewsCandidate } from './types';

function dedupeBySourceUrl(candidates: NewsCandidate[]): NewsCandidate[] {
  const seen = new Set<string>();
  const unique: NewsCandidate[] = [];

  for (const candidate of candidates) {
    const key = normalizeSourceUrl(candidate.sourceUrl);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ ...candidate, sourceUrl: key });
  }

  return unique;
}

export function normalizeSourceUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    parsed.hash = '';
    let path = parsed.pathname.replace(/\/+$/, '');
    if (path === '') path = '/';
    parsed.pathname = path;
    return parsed.toString();
  } catch {
    return url.trim();
  }
}

/** Riot official sources — intended to run every hour */
export async function discoverRiotNewsCandidates(limitPerSource = 5) {
  const candidates = dedupeBySourceUrl(await discoverRiotCandidates(limitPerSource));
  const enqueued = await enqueueCandidates(candidates);
  return { candidates, enqueued, source: 'riot' as const };
}

/** Perplexity discovery — intended to run once per day */
export async function discoverPerplexityNewsCandidates() {
  const candidates = dedupeBySourceUrl(await discoverAllPerplexityArticles());
  const enqueued = await enqueueCandidates(candidates);
  return { candidates, enqueued, source: 'perplexity' as const };
}

/** Full discovery (manual/debug) */
export async function discoverNewsCandidates(): Promise<{
  candidates: NewsCandidate[];
  enqueued: number;
  riot: NewsCandidate[];
  perplexity: NewsCandidate[];
}> {
  const [riot, perplexity] = await Promise.all([
    discoverRiotCandidates(5),
    discoverAllPerplexityArticles(),
  ]);

  const candidates = dedupeBySourceUrl([...riot, ...perplexity]);
  const enqueued = await enqueueCandidates(candidates);

  return { candidates, enqueued, riot, perplexity };
}
