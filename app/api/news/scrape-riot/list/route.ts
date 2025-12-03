import { NextResponse } from 'next/server';
import { scrapeRiotNewsPage } from '@/lib/riot-news-scraper';

export const runtime = 'nodejs';
export const maxDuration = 10;

/**
 * Endpoint para obtener la lista de artículos sin procesarlos
 * Usado por GitHub Actions para obtener URLs y procesarlas una por una
 */
export async function GET(request: Request) {
  try {
    // Verificar autorización
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log(`📋 Fetching Riot news article list...`);

    // Scrapear solo la lista (rápido)
    const articles = await scrapeRiotNewsPage();

    if (articles.length === 0) {
      const today = new Date().toISOString().split('T')[0];
      console.log(`ℹ️ No articles published today (${today})`);
      
      return NextResponse.json({
        success: true,
        message: `No articles published today (${today})`,
        articles: [],
        count: 0,
        date: today,
      });
    }

    console.log(`✅ Found ${articles.length} articles`);

    // Devolver solo la información necesaria
    return NextResponse.json({
      success: true,
      count: articles.length,
      articles: articles.map(a => ({
        title: a.title,
        url: a.url,
        image: a.image,
        category: a.category,
      })),
    });
  } catch (error) {
    console.error('Error fetching article list:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch articles', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
