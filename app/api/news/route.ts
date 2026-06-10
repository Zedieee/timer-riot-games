import { NextResponse } from 'next/server';
import { fetchSanity } from '@/lib/sanity/client';
import { featuredArticlesQuery, type SanityArticleListItem } from '@/lib/sanity/queries';
import { isSanityConfigured } from '@/sanity/env';

export const runtime = 'edge';
export const revalidate = 60;
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!isSanityConfigured()) {
      return NextResponse.json({
        news: [],
        lastUpdate: new Date().toISOString(),
      });
    }

    const articles = await fetchSanity<SanityArticleListItem[]>(featuredArticlesQuery);

    return NextResponse.json({
      news: (articles || []).map((article) => ({
        id: article._id,
        title: article.title,
        summary: article.excerpt,
        slug: article.slug,
        category: article.category,
        date: article.publishedAt,
        image_url: article.heroImage?.url,
      })),
      lastUpdate: articles?.[0]?.publishedAt || new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching news:', error);
    return NextResponse.json({ news: [], lastUpdate: new Date().toISOString() }, { status: 200 });
  }
}
