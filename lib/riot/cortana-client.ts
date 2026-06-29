const CORTANA_BASE_URL =
  'https://psedge-production.pp.sgp.pvp.net/api/v1/articles';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export interface SupportArticle {
  title: string;
  content: string;
  updatedAt: string;
}

export interface SupportArticleRef {
  game: string;
  tag: string;
  slug: string;
}

export const LOL_PATCH_SCHEDULE: SupportArticleRef = {
  game: 'league-of-legends',
  tag: 'gameplay',
  slug: 'patch-schedule-league-of-legends',
};

export const TFT_PATCH_SCHEDULE: SupportArticleRef = {
  game: 'tft',
  tag: 'events',
  slug: 'patch-schedule-teamfight-tactics',
};

/**
 * Fetch a Riot support article via the Cortana API that backs
 * support.riotgames.com. Returns the raw HTML content plus metadata.
 */
export async function fetchSupportArticle(
  ref: SupportArticleRef,
  locale = 'en-us'
): Promise<SupportArticle> {
  const url = `${CORTANA_BASE_URL}/${ref.game}/${ref.tag}/${ref.slug}?locale=${locale}`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
    // Riot's CDN is fine for short-lived caching at the platform level.
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(
      `Cortana request failed for ${ref.game}/${ref.slug}: ${response.status}`
    );
  }

  const data = (await response.json()) as Partial<SupportArticle>;

  if (!data || typeof data.content !== 'string') {
    throw new Error(
      `Cortana response for ${ref.game}/${ref.slug} is missing content`
    );
  }

  return {
    title: data.title ?? '',
    content: data.content,
    updatedAt: data.updatedAt ?? '',
  };
}
