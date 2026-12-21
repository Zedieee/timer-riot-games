import { NewsCard, categoryLabels } from '../NewsCard';
import styles from '../news.module.css';
import layout from '@/app/design-system/legacy-layout.module.css';
import { notFound } from 'next/navigation';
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
      logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
  };

  return (
    <main className={styles.page}>
      <JsonLdScript data={articleJsonLd} />
      <ArticleViewTracker slug={slug} />
      <SideRailAds />
      <article className={layout.container}>
        <header className={styles.intro}>
          <Link href="/news">← Back to News</Link>
          <div className={styles.byline}>
            <span className={styles.category}>{categoryLabels[article.category]}</span>
            <time dateTime={article.publishedAt}>
              {new Date(article.publishedAt).toLocaleDateString('en-US', {
                month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
              })}
            </time>
            <span>{readingTime} min read</span>
            {article.sourceName && <span>{article.sourceName}</span>}
          </div>
          <h1>{article.title}</h1>
          <p>{article.excerpt}</p>
        </header>
        <div className={styles.image}>
          <Image src={article.heroImage.url} alt={article.heroImage.alt || article.title}
            fill loading="eager" sizes="(max-width: 1024px) 100vw, 960px" />
        </div>
        <div className={styles.reading}>
          <div className="article-body"><ArticlePortableText value={article.body} /></div>
          <InContentAd />
          <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
            Read original article at {article.sourceName || 'source'} ↗
          </a>
        </div>
        {related.length > 0 && (
          <section className={styles.related}>
            <h2>Related Articles</h2>
            <div className={styles.grid}>
              {related.map(item => <NewsCard key={item._id} article={item} related />)}
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
