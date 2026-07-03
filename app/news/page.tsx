import Navigation from '../components/Navigation';
import SideRailAds from '../components/SideRailAds';
import InContentAd from '../components/InContentAd';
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
import Image from 'next/image';
import { absoluteUrl, INDEXABLE_ROBOTS } from '@/lib/seo/site';

export const dynamic = 'force-dynamic';
export const revalidate = 60;

const ITEMS_PER_PAGE = 12;

const categoryColors = {
  riot: 'bg-[#C8AA6E]',
  esports: 'bg-[#0BC6E3]',
  streamers: 'bg-purple-500',
  patches: 'bg-emerald-500',
};

const categoryLabels = {
  riot: 'Riot Games',
  esports: 'Esports',
  streamers: 'Streamers',
  patches: 'Patches',
};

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
      <head>
        {prevPage && <link rel="prev" href={absoluteUrl(prevPage)} />}
        {nextPage && <link rel="next" href={absoluteUrl(nextPage)} />}
      </head>

      <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
        <Navigation />
        <SideRailAds />

        <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
          <div className="mb-12">
            <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4 tracking-tight">LoL News</h1>
            <p className="text-[#A09B8C] text-lg">
              Latest updates on Riot Games, esports, streamers, and game patches
            </p>
          </div>

          <div className="flex flex-wrap gap-2 mb-10">
            <Link
              href="/news"
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                !category
                  ? 'bg-[#C8AA6E] text-black border-[#C8AA6E]'
                  : 'border-[rgba(200,170,110,0.2)] text-[#A09B8C] hover:border-[#C8AA6E]'
              }`}
            >
              All
            </Link>
            {validCategories.map((value) => (
              <Link
                key={value}
                href={buildNewsPath(1, value)}
                className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                  category === value
                    ? 'bg-[#C8AA6E] text-black border-[#C8AA6E]'
                    : 'border-[rgba(200,170,110,0.2)] text-[#A09B8C] hover:border-[#C8AA6E]'
                }`}
              >
                {categoryLabels[value]}
              </Link>
            ))}
          </div>

          {news.length === 0 ? (
            <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-12 text-center">
              <p className="text-[#A09B8C] text-lg mb-4">No news available yet</p>
              <p className="text-[#5B5A56] text-sm">
                {isSanityConfigured()
                  ? 'New articles will appear here after the daily news pipeline runs.'
                  : 'Configure Sanity CMS env vars to enable the news blog.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {news.map((article) => (
                <article
                  key={article._id}
                  className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl overflow-hidden hover:border-[rgba(200,170,110,0.25)] transition-colors group"
                >
                  <Link href={`/news/${article.slug}`} className="block">
                    <div className="aspect-video overflow-hidden relative bg-[#0A0E12]">
                      <Image
                        src={article.heroImage.url}
                        alt={article.heroImage.alt || article.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-3 mb-3">
                        <span
                          className={`${categoryColors[article.category]} text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}
                        >
                          {categoryLabels[article.category]}
                        </span>
                        <span className="text-[#5B5A56] text-sm">
                          {new Date(article.publishedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h2 className="text-xl font-bold text-[#F0E6D2] mb-3 tracking-tight group-hover:text-[#C8AA6E] transition-colors">
                        {article.title}
                      </h2>

                      <p className="text-[#A09B8C] text-[0.9375rem] leading-relaxed mb-4 line-clamp-3">
                        {article.excerpt}
                      </p>

                      <span className="text-[#C8AA6E] text-sm font-semibold group-hover:text-[#F0E6D2] transition-colors">
                        Read more →
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          )}

          <InContentAd />

          {totalPages > 1 && (
            <div className="mt-12">
              <div className="flex items-center justify-center gap-2">
                {currentPage > 1 ? (
                  <Link
                    href={buildNewsPath(currentPage - 1, category)}
                    className="px-4 py-2 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-lg text-[#F0E6D2] hover:border-[#C8AA6E] hover:text-[#C8AA6E] transition-colors"
                    rel="prev"
                  >
                    ← Previous
                  </Link>
                ) : (
                  <span className="px-4 py-2 bg-[#111318] border border-[rgba(200,170,110,0.06)] rounded-lg text-[#5B5A56] cursor-not-allowed">
                    ← Previous
                  </span>
                )}

                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <Link
                        key={pageNum}
                        href={buildNewsPath(pageNum, category)}
                        className={`px-4 py-2 rounded-lg border transition-colors ${
                          pageNum === currentPage
                            ? 'bg-[#C8AA6E] border-[#C8AA6E] text-black font-bold'
                            : 'bg-[#111318] border-[rgba(200,170,110,0.12)] text-[#F0E6D2] hover:border-[#C8AA6E] hover:text-[#C8AA6E]'
                        }`}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}
                </div>

                {currentPage < totalPages ? (
                  <Link
                    href={buildNewsPath(currentPage + 1, category)}
                    className="px-4 py-2 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-lg text-[#F0E6D2] hover:border-[#C8AA6E] hover:text-[#C8AA6E] transition-colors"
                    rel="next"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="px-4 py-2 bg-[#111318] border border-[rgba(200,170,110,0.06)] rounded-lg text-[#5B5A56] cursor-not-allowed">
                    Next →
                  </span>
                )}
              </div>

              <p className="text-center text-[#5B5A56] text-sm mt-4">
                Page {currentPage} of {totalPages} • {total} total articles
              </p>
            </div>
          )}
        </main>

        <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
          <p>© {new Date().getFullYear()} LoL Season Timer</p>
        </footer>
      </div>
    </>
  );
}
