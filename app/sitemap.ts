import { MetadataRoute } from 'next';
import { fetchSanity } from '@/lib/sanity/client';
import { sitemapArticlesQuery } from '@/lib/sanity/queries';
import { isSanityConfigured } from '@/sanity/env';
import { SITE_URL } from '@/lib/seo/site';
import { CUTOFF_REGIONS, CUTOFF_TIERS, regionSlug } from '@/lib/cutoff/config';

export const revalidate = 3600;

const staticPaths = [
  '/',
  '/lol-season-end',
  '/lol-ranked-reset',
  '/lol-split-end',
  '/lol-split-1-end',
  '/lol-split-2-end',
  '/lol-split-3-end',
  '/tools',
  '/lol-decay-calculator',
  '/tft-decay-calculator',
  '/tools/rank-calculator',
  '/lol-season-end-na',
  '/lol-season-end-euw',
  '/lol-season-end-lan',
  '/tft',
  '/tft-set-end',
  '/tft-next-set',
  '/rank-rush',
  '/guides',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/news',
];

const staticPriorities: Record<string, number> = {
  '/': 1.0,
  '/lol-season-end': 0.95,
  '/lol-ranked-reset': 0.9,
  '/lol-split-end': 0.9,
  '/tft-set-end': 0.9,
  '/news': 0.9,
  '/tft': 0.88,
  '/lol-decay-calculator': 0.88,
  '/tft-decay-calculator': 0.86,
  '/tft-next-set': 0.88,
  '/tools': 0.85,
  '/lol-split-1-end': 0.85,
  '/lol-split-2-end': 0.85,
  '/lol-split-3-end': 0.85,
  '/tools/rank-calculator': 0.84,
  '/guides': 0.82,
  '/lol-season-end-na': 0.82,
  '/lol-season-end-euw': 0.82,
  '/lol-season-end-lan': 0.82,
  '/rank-rush': 0.8,
  '/about': 0.8,
  '/contact': 0.7,
  '/privacy': 0.5,
  '/terms': 0.5,
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${SITE_URL}${path === '/' ? '' : path}`,
    changeFrequency: path === '/' || path.includes('season') || path.includes('split') || path.startsWith('/tft') ? 'daily' : 'weekly',
    priority: staticPriorities[path] ?? 0.75,
  }));

  let articleRoutes: MetadataRoute.Sitemap = [];

  if (isSanityConfigured()) {
    const articles = await fetchSanity<Array<{ slug: string; publishedAt: string }>>(sitemapArticlesQuery);
    articleRoutes = (articles || []).map((article) => ({
      url: `${SITE_URL}/news/${article.slug}`,
      lastModified: new Date(article.publishedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
  }

  const lpCutoffRoutes: MetadataRoute.Sitemap = CUTOFF_REGIONS.flatMap((region) =>
    CUTOFF_TIERS.flatMap((tier) => {
      const isTopLanding =
        tier === 'challenger' && (region === 'NA' || region === 'EUW' || region === 'KR');
      return [
        {
          url: `${SITE_URL}/lp-cutoff/${regionSlug(region)}/${tier}`,
          changeFrequency: 'daily' as const,
          priority: isTopLanding ? 0.92 : 0.86,
        },
        {
          url: `${SITE_URL}/tft-lp-cutoff/${regionSlug(region)}/${tier}`,
          changeFrequency: 'daily' as const,
          priority: isTopLanding ? 0.9 : 0.84,
        },
      ];
    })
  );

  return [...staticRoutes, ...lpCutoffRoutes, ...articleRoutes];
}
