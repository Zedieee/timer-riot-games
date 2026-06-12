import { NextRequest, NextResponse } from 'next/server';
import { resolveHeroImage } from '@/lib/news/image';
import { scrapeRiotArticle } from '@/lib/news/riot-sources';
import { scrapeArticle } from '@/lib/news/scraper';
import type { NewsCategory } from '@/lib/news/types';
import { getWriteClient, patchArticleHeroImage } from '@/lib/sanity/write-client';

export const runtime = 'nodejs';
export const maxDuration = 300;

function isAuthorized(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
}

function isBrokenHeroUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (url.includes('data:image')) return true;
  if (url.includes('leagueoflegends.comdata:')) return true;
  if (url.includes('/news/placeholders/')) return true;
  return false;
}

async function resolveHeroFromSource(input: {
  sourceUrl: string;
  title: string;
  category: NewsCategory;
  slugSeed: string;
  listThumbnail?: string;
}) {
  const isRiotSource =
    input.sourceUrl.includes('leagueoflegends.com') ||
    input.sourceUrl.includes('riotgames.com') ||
    input.sourceUrl.includes('teamfighttactics.leagueoflegends.com');

  const scraped = isRiotSource
    ? await scrapeRiotArticle(input.sourceUrl)
    : await scrapeArticle(input.sourceUrl);

  return resolveHeroImage({
    scrapedImage: scraped?.image,
    listThumbnail: input.listThumbnail,
    category: input.category,
    title: input.title,
    slugSeed: input.slugSeed,
    pageUrl: input.sourceUrl,
    overwriteCloudinary: true,
  });
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(Number(searchParams.get('limit') ?? 10), 1), 25);
    const force = searchParams.get('force') === 'true';

    const client = getWriteClient();
    const articles = await client.fetch<
      Array<{
        _id: string;
        title: string;
        sourceUrl: string;
        category: NewsCategory;
        heroImage?: { url?: string; alt?: string };
        slug?: { current?: string };
      }>
    >(
      force
        ? `*[_type == "article" && status == "published" && defined(sourceUrl)] | order(publishedAt desc) [0...$limit] {
            _id,
            title,
            sourceUrl,
            category,
            heroImage,
            "slug": slug.current
          }`
        : `*[_type == "article" && status == "published" && defined(sourceUrl)] | order(publishedAt desc) [0...$limit] {
            _id,
            title,
            sourceUrl,
            category,
            heroImage,
            "slug": slug.current
          }`,
      { limit }
    );

    const targets = force
      ? articles
      : articles.filter((article) => isBrokenHeroUrl(article.heroImage?.url));

    const results: Array<{ id: string; title: string; oldUrl?: string; newUrl: string; status: string }> = [];

    for (const article of targets) {
      try {
        const heroImage = await resolveHeroFromSource({
          sourceUrl: article.sourceUrl,
          title: article.title,
          category: article.category || 'riot',
          slugSeed: article.slug?.current || article.title,
        });

        if (heroImage.url === article.heroImage?.url) {
          results.push({
            id: article._id,
            title: article.title,
            oldUrl: article.heroImage?.url,
            newUrl: heroImage.url,
            status: 'unchanged',
          });
          continue;
        }

        await patchArticleHeroImage(article._id, heroImage);
        results.push({
          id: article._id,
          title: article.title,
          oldUrl: article.heroImage?.url,
          newUrl: heroImage.url,
          status: 'fixed',
        });
      } catch (error) {
        results.push({
          id: article._id,
          title: article.title,
          oldUrl: article.heroImage?.url,
          newUrl: '',
          status: error instanceof Error ? error.message : 'failed',
        });
      }
    }

    return NextResponse.json({
      success: true,
      scanned: articles.length,
      targeted: targets.length,
      fixed: results.filter((item) => item.status === 'fixed').length,
      unchanged: results.filter((item) => item.status === 'unchanged').length,
      results,
      hint:
        targets.length >= limit
          ? 'Call again with ?force=true&limit=25 to repair more articles'
          : 'Repair batch complete',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Repair failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
