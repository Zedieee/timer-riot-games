import Navigation from '../components/Navigation';
import { supabase } from '@/lib/supabase';
import type { Metadata } from 'next';
import Link from 'next/link';

// Dynamic rendering for searchParams
export const dynamic = 'force-dynamic';
export const revalidate = 60; // 1 minute cache

interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  date: string;
  source: string;
  source_url: string;
  slug: string;
  image_url?: string;
  views?: number;
}

const ITEMS_PER_PAGE = 12;

async function getNews(page: number): Promise<{ articles: NewsArticle[], total: number }> {
  try {
    const offset = (page - 1) * ITEMS_PER_PAGE;
    
    // Optimized query with select only needed fields for listing
    const { data, error, count } = await supabase
      .from('news')
      .select('id, title, summary, category, date, slug, image_url, source, source_url, content, views', { count: 'exact' })
      .order('date', { ascending: false })
      .range(offset, offset + ITEMS_PER_PAGE - 1);

    if (error) {
      console.log('Supabase error:', error);
      return { articles: [], total: 0 };
    }

    return { articles: data || [], total: count || 0 };
  } catch (error) {
    console.log('Error fetching news:', error);
    return { articles: [], total: 0 };
  }
}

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

export async function generateMetadata({ 
  searchParams 
}: { 
  searchParams: Promise<{ page?: string }> 
}): Promise<Metadata> {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const pageTitle = page > 1 ? ` - Page ${page}` : '';
  
  return {
    title: `LoL News - Latest League of Legends Updates${pageTitle}`,
    description: "Stay updated with the latest League of Legends news, esports, streamers, and game updates.",
    alternates: {
      canonical: page === 1 ? '/news' : `/news?page=${page}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function NewsPage({ 
  searchParams 
}: { 
  searchParams: Promise<{ page?: string }> 
}) {
  const params = await searchParams;
  const currentPage = Number(params.page) || 1;
  const { articles: news, total } = await getNews(currentPage);
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const prevPage = currentPage > 1 ? (currentPage === 2 ? '/news' : `/news?page=${currentPage - 1}`) : null;
  const nextPage = currentPage < totalPages ? `/news?page=${currentPage + 1}` : null;

  return (
    <>
      {/* SEO Pagination Tags */}
      <head>
        {prevPage && <link rel="prev" href={`https://endofseasontracker.com${prevPage}`} />}
        {nextPage && <link rel="next" href={`https://endofseasontracker.com${nextPage}`} />}
      </head>
      
      <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
        <Navigation />

      <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4 tracking-tight">LoL News</h1>
          <p className="text-[#A09B8C] text-lg">
            Latest updates on Riot Games, esports, streamers, and game patches
          </p>
        </div>

        {news.length === 0 ? (
          <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-12 text-center">
            <p className="text-[#A09B8C] text-lg mb-4">No news available yet</p>
            <p className="text-[#5B5A56] text-sm">News will be generated automatically. Check back soon!</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {news.map((article: NewsArticle) => (
              <article 
                key={article.id} 
                className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl overflow-hidden hover:border-[rgba(200,170,110,0.25)] transition-colors group"
              >
                <a href={`/news/${article.slug}`} className="block">
                  {article.image_url && (
                    <div className="aspect-video overflow-hidden">
                      <img 
                        src={article.image_url} 
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}
                  
                  <div className="p-8">
                    <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`${categoryColors[article.category]} text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}>
                      {categoryLabels[article.category]}
                    </span>
                    <span className="text-[#5B5A56] text-sm">
                      {new Date(article.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                    <h2 className="text-2xl font-bold text-[#F0E6D2] mb-3 tracking-tight group-hover:text-[#C8AA6E] transition-colors">
                      {article.title}
                    </h2>

                    <p className="text-[#A09B8C] text-[0.9375rem] leading-relaxed mb-4">
                      {article.summary}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-[#C8AA6E] text-sm font-semibold group-hover:text-[#F0E6D2] transition-colors">
                        Read more →
                      </span>
                      <span className="text-[#5B5A56] text-xs">
                        {article.source}
                      </span>
                    </div>
                  </div>
                </a>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-12">
            <div className="flex items-center justify-center gap-2">
              {/* Previous Button */}
              {currentPage > 1 ? (
                <Link
                  href={currentPage === 2 ? '/news' : `/news?page=${currentPage - 1}`}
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

              {/* Page Numbers */}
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
                      href={pageNum === 1 ? '/news' : `/news?page=${pageNum}`}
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

              {/* Next Button */}
              {currentPage < totalPages ? (
                <Link
                  href={`/news?page=${currentPage + 1}`}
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

            {/* Page Info */}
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
