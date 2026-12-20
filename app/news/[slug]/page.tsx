import { notFound } from 'next/navigation';
import Navigation from '@/app/components/Navigation';
import SideRailAds from '@/app/components/SideRailAds';
import InContentAd from '@/app/components/InContentAd';
import ArticleViewTracker from '@/app/components/ArticleViewTracker';
import ArticlePortableText from '@/lib/sanity/portable-text';
import { fetchSanity } from '@/lib/sanity/client';
import { isSanityConfigured } from '@/sanity/env';
import {
  articleBySlugQuery,
  estimateReadingTime,
  relatedArticlesQuery,
  type SanityArticle,
  type SanityArticleListItem,
} from '@/lib/sanity/queries';
import Link from 'next/link';
import Image from 'next/image';
import { absoluteUrl, INDEXABLE_ROBOTS, NOINDEX_ROBOTS, SITE_NAME } from '@/lib/seo/site';
import { JsonLdScript } from '@/lib/seo/json-ld';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

const categoryColors = {
  riot: 'bg-site-accent',
  esports: 'bg-site-info',
  streamers: 'bg-purple-500',
  patches: 'bg-emerald-500',
};

const categoryLabels = {
  riot: 'Riot Games',
  esports: 'Esports',
  streamers: 'Streamers',
  patches: 'Patches',
};

async function getArticle(slug: string): Promise<SanityArticle | null> {
  if (!isSanityConfigured()) return null;
  return fetchSanity<SanityArticle | null>(articleBySlugQuery, { slug });
}

async function getRelatedArticles(category: SanityArticle['category'], slug: string) {
  return fetchSanity<SanityArticleListItem[]>(relatedArticlesQuery, { category, slug });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return {
      title: 'Article Not Found',
      robots: NOINDEX_ROBOTS,
    };
  }

  const articleUrl = absoluteUrl(`/news/${slug}`);
  const ogImageUrl = article.heroImage?.url;
  const fallbackOg = `${absoluteUrl('/api/og')}?title=${encodeURIComponent(article.title)}&category=${article.category}`;

  return {
    title: `${article.title} - LoL News`,
    description: article.excerpt,
    alternates: { canonical: articleUrl },
    robots: INDEXABLE_ROBOTS,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      url: articleUrl,
      publishedTime: article.publishedAt,
      images: [
        {
          url: ogImageUrl || fallbackOg,
          width: 1200,
          height: 630,
          alt: article.heroImage?.alt || article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.excerpt,
      images: [ogImageUrl || fallbackOg],
    },
  };
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    notFound();
  }

  const related = await getRelatedArticles(article.category, slug);
  const readingTime = estimateReadingTime(article.body);
  const articleUrl = absoluteUrl(`/news/${slug}`);
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.excerpt,
    image: [article.heroImage.url],
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: absoluteUrl('/icon.png') },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
  };

  return (
    <div className="min-h-screen bg-site-canvas">
      <JsonLdScript data={articleJsonLd} />
      <ArticleViewTracker slug={slug} />
      <Navigation />
      <SideRailAds />

      <article>
        <div className="relative h-[42vh] min-h-[320px] max-h-[520px] overflow-hidden">
          <Image
            src={article.heroImage.url}
            alt={article.heroImage.alt || article.title}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-site-canvas via-site-canvas/70 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 max-w-4xl mx-auto px-6 sm:px-8 pb-10">
            <span
              className={`${categoryColors[article.category]} text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider`}
            >
              {categoryLabels[article.category]}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-site-text mt-4 tracking-tight leading-tight">
              {article.title}
            </h1>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6 sm:px-8 py-10">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-site-accent hover:text-site-text transition-colors mb-8 text-sm font-semibold"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to News
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-site-dim text-sm mb-8 pb-8 border-b border-site-contrast/10">
            <time dateTime={article.publishedAt}>
              {new Date(article.publishedAt).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </time>
            <span>•</span>
            <span>{readingTime} min read</span>
            {article.sourceName && (
              <>
                <span>•</span>
                <span>{article.sourceName}</span>
              </>
            )}
          </div>

          <p className="text-xl text-site-muted leading-relaxed mb-12 font-medium">{article.excerpt}</p>

          <div className="article-body">
            <ArticlePortableText value={article.body} />
          </div>

          <InContentAd />

          <div className="mt-12 pt-8 border-t border-site-contrast/10">
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-site-accent hover:text-site-info transition-colors font-semibold"
            >
              Read original article at {article.sourceName || 'source'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </a>
          </div>

          {related.length > 0 && (
            <section className="mt-16 pt-10 border-t border-site-contrast/10">
              <h2 className="text-2xl font-bold text-site-text mb-6">Related Articles</h2>
              <div className="grid gap-6 md:grid-cols-3">
                {related.map((item) => (
                  <Link
                    key={item._id}
                    href={`/news/${item.slug}`}
                    className="group bg-site-surface border border-site-contrast/10 rounded-xl overflow-hidden hover:border-site-contrast/10 transition-colors"
                  >
                    <div className="aspect-video relative">
                      <Image
                        src={item.heroImage.url}
                        alt={item.heroImage.alt || item.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-site-text font-semibold group-hover:text-site-accent transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>

      <footer className="text-center py-8 text-site-dim text-xs border-t border-site-contrast/10 mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
