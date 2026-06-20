export type NewsCategory = 'riot' | 'esports' | 'streamers' | 'patches';

export interface NewsCandidate {
  title: string;
  summary: string;
  sourceUrl: string;
  sourceName: string;
  category: NewsCategory;
  imageUrl?: string;
  publishedAt?: string;
  gameTags?: string[];
  /** Where the candidate came from. Perplexity items carry their own content. */
  sourceType?: 'riot' | 'perplexity';
  /**
   * Ready-to-use content provided by discovery (e.g. Perplexity summary).
   * When present, the pipeline skips scraping the source URL.
   */
  prewrittenContent?: string;
}

/** True when a candidate already includes usable content and must not be scraped. */
export function isPrewrittenCandidate(
  candidate: Pick<NewsCandidate, 'prewrittenContent' | 'sourceType'>
): boolean {
  return Boolean(
    (candidate.prewrittenContent && candidate.prewrittenContent.trim().length >= 80) ||
      candidate.sourceType === 'perplexity'
  );
}

export interface QueueItem extends NewsCandidate {
  enqueuedAt: string;
  attempts?: number;
}

export interface RewrittenArticle {
  title: string;
  excerpt: string;
  blocks: PortableTextBlockInput[];
}

export interface PortableTextBlockInput {
  _type: 'block';
  _key?: string;
  style: 'normal' | 'h2' | 'h3' | 'blockquote';
  listItem?: 'bullet' | 'number';
  level?: number;
  children: Array<{ _type: 'span'; _key?: string; text: string; marks?: string[] }>;
  markDefs?: Array<{ _key: string; _type: 'link'; href: string }>;
}

export interface ProcessResult {
  success: boolean;
  slug?: string;
  title?: string;
  reason?: string;
  /** If true, do not requeue — mark as failed */
  permanent?: boolean;
}

export const NEWS_CATEGORIES: NewsCategory[] = ['riot', 'esports', 'streamers', 'patches'];

export const CATEGORY_LABELS: Record<NewsCategory, string> = {
  riot: 'Riot Games',
  esports: 'Esports',
  streamers: 'Streamers',
  patches: 'Patches',
};

export const PLACEHOLDER_IMAGES: Record<NewsCategory, string> = {
  riot: '/news/placeholders/riot.svg',
  esports: '/news/placeholders/esports.svg',
  streamers: '/news/placeholders/streamers.svg',
  patches: '/news/placeholders/patches.svg',
};
