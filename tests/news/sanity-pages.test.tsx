import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NewsPage from '@/app/(site)/news/page';
import ArticlePage, { generateMetadata } from '@/app/(site)/news/[slug]/page';
import { fetchSanity } from '@/lib/sanity/client';
import { articleBySlugQuery, articlesByCategoryCountQuery, articlesByCategoryQuery, relatedArticlesQuery, type SanityArticle } from '@/lib/sanity/queries';
import { isSanityConfigured } from '@/sanity/env';

vi.mock('@/lib/sanity/client', () => ({ fetchSanity: vi.fn() }));
vi.mock('@/sanity/env', () => ({ isSanityConfigured: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/SideRailAds', () => ({ default: () => null }));
vi.mock('@/app/components/InContentAd', () => ({ default: () => null }));
vi.mock('@/app/components/ArticleViewTracker', () => ({ default: () => null }));

const article: SanityArticle = {
  _id: 'fixture-article',
  slug: 'fixture-news',
  title: 'Fixture ranked news',
  excerpt: 'Fixture description',
  category: 'riot',
  heroImage: { url: '/logo.png', alt: 'Fixture logo' },
  sourceUrl: 'https://example.invalid/source',
  publishedAt: '2026-12-17T00:00:00Z',
  status: 'published',
  body: [{
    _type: 'block',
    _key: 'fixture-block',
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: 'fixture-span', text: 'Fixture Portable Text paragraph.', marks: [] }],
  }],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(isSanityConfigured).mockReturnValue(true);
  vi.mocked(fetchSanity).mockImplementation(async (query) => {
    if (query === articlesByCategoryQuery) return [article];
    if (query === articlesByCategoryCountQuery) return 13;
    if (query === articleBySlugQuery) return article;
    if (query === relatedArticlesQuery) return [];
    throw new Error('Unexpected GROQ query in Sanity fixtures');
  });
});

describe('Sanity news rendering with fixtures', () => {
  it('passes pagination and category parameters and renders canonical article links', async () => {
    const markup = renderToStaticMarkup(await NewsPage({ searchParams: Promise.resolve({ page: '2', category: 'riot' }) }));
    expect(fetchSanity).toHaveBeenCalledWith(articlesByCategoryQuery, { start: 12, end: 24, category: 'riot' });
    expect(fetchSanity).toHaveBeenCalledWith(articlesByCategoryCountQuery, { category: 'riot' });
    expect(markup).toContain('/news/fixture-news');
    expect(markup).toContain(article.title);
    expect(markup).toContain('<link rel="prev"');
    expect(markup).not.toContain('<head>');
  });

  it('renders actual Portable Text and retains article metadata', async () => {
    const params = Promise.resolve({ slug: article.slug });
    const markup = renderToStaticMarkup(await ArticlePage({ params }));
    expect(markup).toContain('Fixture Portable Text paragraph.');
    expect(markup).toContain(article.title);
    const metadata = await generateMetadata({ params });
    expect(metadata.alternates?.canonical).toBe('https://endofseasontracker.com/news/fixture-news');
    expect(metadata.description).toBe(article.excerpt);
  });

  it('returns not-found metadata and a 404 without a configured Sanity instance', async () => {
    vi.mocked(isSanityConfigured).mockReturnValue(false);
    const params = Promise.resolve({ slug: 'missing-fixture' });
    await expect(ArticlePage({ params })).rejects.toMatchObject({ digest: expect.stringContaining('404') });
    expect(await generateMetadata({ params })).toMatchObject({
      title: 'Article Not Found',
      robots: { index: false },
    });
    expect(fetchSanity).not.toHaveBeenCalled();
  });

  it('preserves editorial text in the NewsArticle script without introducing HTML', async () => {
    const title = '</ScRiPt><span>fixture headline</span>';
    vi.mocked(fetchSanity).mockResolvedValueOnce({ ...article, title });
    const params = Promise.resolve({ slug: article.slug });
    const markup = renderToStaticMarkup(await ArticlePage({ params }));
    const scripts = [...markup.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)];

    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0][1])).toMatchObject({
      '@type': 'NewsArticle',
      headline: title,
      mainEntityOfPage: { '@id': 'https://endofseasontracker.com/news/fixture-news' },
    });
    expect(markup).not.toContain('<span>fixture headline</span>');
  });
});
