import { NewsCard, categoryLabels } from './NewsCard';
import styles from './news.module.css';
import layout from '@/app/design-system/legacy-layout.module.css';
import PageMasthead from '@/app/components/PageMasthead';
import { EmptyState } from '@/app/design-system/feedback';
import SideRailAds from '@/app/components/SideRailAds';
import InContentAd from '@/app/components/InContentAd';
import { fetchSanity } from '@/lib/sanity/client';
import {
  articlesByCategoryCountQuery,
  articlesByCategoryQuery,
  articlesCountQuery,
  articlesQuery,
  type SanityArticleListItem,
} from '@/lib/sanity/queries';
import type { NewsCategory } from '@/lib/news/types';
import { isSanityConfigured } from '@/sanity/env';
import type { Metadata } from 'next';
import Link from 'next/link';
import { absoluteUrl, INDEXABLE_ROBOTS } from '@/lib/seo/site';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

const ITEMS_PER_PAGE = 12;

const validCategories: NewsCategory[] = ['riot', 'esports', 'streamers', 'patches'];

async function getNews(
  page: number,
  category?: NewsCategory
): Promise<{ articles: SanityArticleListItem[]; total: number }> {
  if (!isSanityConfigured()) {
    return { articles: [], total: 0 };
  }

  const start = (page - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;

  if (category) {
    const [articles, total] = await Promise.all([
      fetchSanity<SanityArticleListItem[]>(articlesByCategoryQuery, { category, start, end }),
      fetchSanity<number>(articlesByCategoryCountQuery, { category }),
    ]);
    return { articles: articles || [], total: total || 0 };
  }

  const [articles, total] = await Promise.all([
    fetchSanity<SanityArticleListItem[]>(articlesQuery, { start, end }),
    fetchSanity<number>(articlesCountQuery),
  ]);

  return { articles: articles || [], total: total || 0 };
}

function buildNewsPath(page: number, category?: NewsCategory): string {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', String(page));
  if (category) params.set('category', category);
  const query = params.toString();
  return query ? `/news?${query}` : '/news';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const category = validCategories.includes(params.category as NewsCategory)
    ? (params.category as NewsCategory)
    : undefined;
  const pageTitle = page > 1 ? ` - Page ${page}` : '';
  const path = buildNewsPath(page, category);
  const isPrimaryListing = page === 1 && !category;

  return {
    title: `LoL News - Latest League of Legends Updates${pageTitle}`,
    description:
      'Stay updated with the latest League of Legends news, esports, streamers, and game updates.',
    alternates: {
      canonical: absoluteUrl(path),
    },
    robots: isPrimaryListing ? INDEXABLE_ROBOTS : { index: false, follow: true },
  };
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string }>;
}) {
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const category = validCategories.includes(params.category as NewsCategory)
    ? (params.category as NewsCategory)
    : undefined;

  const { articles: news, total } = await getNews(currentPage, category);
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const prevPage = currentPage > 1 ? buildNewsPath(currentPage - 1, category) : null;
  const nextPage = currentPage < totalPages ? buildNewsPath(currentPage + 1, category) : null;

  return (
    <>
      {prevPage && <link rel="prev" href={absoluteUrl(prevPage)} />}
      {nextPage && <link rel="next" href={absoluteUrl(nextPage)} />}

      <main className={styles.page}>
        <SideRailAds />
        <PageMasthead kicker="League of Legends · Newsroom" title="LoL News">
          Latest updates on Riot Games, esports, streamers, and game patches
        </PageMasthead>
        <div className={layout.container}>
          <nav className={styles.filters} aria-label="News categories">
            <Link href="/news" aria-current={!category ? 'page' : undefined}>All</Link>
            {validCategories.map(value => (
              <Link key={value} href={buildNewsPath(1, value)} aria-current={category === value ? 'page' : undefined}>
                {categoryLabels[value]}
              </Link>
            ))}
          </nav>
          {news.length === 0 ? (
            <EmptyState title="No news available yet" description="Check back later for the latest updates."
              action={category || currentPage > 1 ? <Link href="/news">Browse all news</Link> : undefined} />
          ) : (
            <div className={styles.grid}>
              {news.map((article, index) => (
                <NewsCard key={article._id} article={article} lead={index === 0} />
              ))}
            </div>
          )}
          <InContentAd />
          {totalPages > 1 && (
            <nav className={styles.pages} aria-label="News pages">
              {prevPage && <Link href={prevPage} rel="prev">← Previous</Link>}
              <div>
                {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                  const number = Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + index;
                  return (
                    <Link key={number} href={buildNewsPath(number, category)}
                      aria-current={currentPage === number ? 'page' : undefined}>{number}</Link>
                  );
                })}
              </div>
              {nextPage && <Link href={nextPage} rel="next">Next →</Link>}
              <p>Page {currentPage} of {totalPages} · {total} total articles</p>
            </nav>
          )}
        </div>
      </main>
    </>
  );
}
