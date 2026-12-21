import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import config from '@/next.config';
import { SITE_URL } from '@/lib/seo/site';
import { generateMetadata as listMetadata } from '@/app/(site)/news/page';
import Article, { generateMetadata as articleMetadata } from '@/app/(site)/news/[slug]/page';
import { articleBySlugQuery, sitemapArticlesQuery } from '@/lib/sanity/queries';
import { fetchSanity } from '@/lib/sanity/client';

vi.mock('@/sanity/env', () => ({ isSanityConfigured: () => true }));
vi.mock('@/lib/sanity/client', () => ({ fetchSanity: vi.fn() }));
vi.mock('@/app/components/InContentAd', () => ({ default: () => null }));
vi.mock('@/app/components/SideRailAds', () => ({ default: () => null }));

const item = {
  _id: 'test', title: 'Example patch', slug: 'example-patch', category: 'patches',
  excerpt: 'Sample article', publishedAt: '2026-12-01T12:00:00Z',
  sourceName: 'Fixture', sourceUrl: 'https://example.test/article',
  heroImage: { url: 'https://cdn.sanity.io/example.png', alt: 'Example' },
  body: [{ _type: 'block', _key: 'sample', style: 'normal', markDefs: [],
    children: [{ _type: 'span', _key: 'copy', marks: [], text: 'Readable from the server.' }] }],
};

describe('public SEO contracts', () => {
  it('keeps public routes, both ladders and published slugs discoverable', async () => {
    vi.mocked(fetchSanity).mockImplementation(async query => query === sitemapArticlesQuery ? [item] : []);
    const urls = (await sitemap()).map(entry => entry.url);
    const expected = ['', '/tools', '/tools/rank-calculator', '/lol-decay-calculator', '/tft-decay-calculator',
      '/lol-ranked-reset', '/lol-season-end', '/lol-season-end-na', '/lol-season-end-euw', '/lol-season-end-lan',
      '/lol-split-end', '/lol-split-1-end', '/lol-split-2-end', '/lol-split-3-end', '/tft', '/tft-set-end',
      '/tft-next-set', '/rank-rush', '/about', '/contact', '/guides', '/privacy', '/terms', '/news', '/news/example-patch'];
    for (const ladder of ['lp-cutoff', 'tft-lp-cutoff']) {
      for (const server of ['na','euw','eune','kr','jp','lan','las','br','oce','ru','tr']) {
        for (const tier of ['challenger','grandmaster']) expected.push('/' + ladder + '/' + server + '/' + tier);
      }
    }
    expect(urls.sort()).toEqual(expected.map(path => SITE_URL + path).sort());
    expect(robots().sitemap).toBe(SITE_URL + '/sitemap.xml');
  });

  it('retains the two permanent calculator redirects', async () => {
    expect(await config.redirects?.()).toEqual(expect.arrayContaining([
      { source: '/tools/games-calculator', destination: '/tools/rank-calculator', permanent: true },
      { source: '/tools/decay-tracker', destination: '/lol-decay-calculator', permanent: true },
    ]));
  });

  it('keeps filtered and paginated news out of the index with self canonicals', async () => {
    const result = await listMetadata({ searchParams: Promise.resolve({ page: '2', category: 'patches' }) });
    expect(result.robots).toMatchObject({ index: false, follow: true });
    expect(result.alternates?.canonical).toBe(SITE_URL + '/news?page=2&category=patches');
  });

  it('uses the same published article URL for canonical, Open Graph and structured data', async () => {
    vi.mocked(fetchSanity).mockImplementation(async query => query === articleBySlugQuery ? item : []);
    const props = { params: Promise.resolve({ slug: item.slug }) };
    const url = SITE_URL + '/news/' + item.slug;
    const meta = await articleMetadata(props);
    expect(meta.alternates?.canonical).toBe(url);
    expect(meta.openGraph?.url).toBe(url);
    expect(meta.twitter?.images).toEqual([item.heroImage.url]);
    const html = renderToStaticMarkup(await Article(props));
    const data = JSON.parse(html.match(/<script[^>]*application\/ld\+json[^>]*>(.*?)<\/script>/)![1]);
    expect(data.mainEntityOfPage['@id']).toBe(url);
    expect(data.publisher.logo.url).toBe(SITE_URL + '/logo.png');
    expect(html).toContain('Readable from the server.');
  });
});
