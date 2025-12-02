import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeRiotNewsPage, scrapeRiotArticle } from '@/lib/riot-news-scraper';
import { enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ProcessedArticle {
  title: string;
  summary: string;
  content: string;
  category: string;
  source: string;
  source_url: string;
  image_url?: string;
  scraped_content?: string;
}

/**
 * Procesa artículos de Riot en segundo plano
 */
async function processRiotArticlesInBackground(articles: any[]) {
  console.log(`🚀 Starting background processing of ${articles.length} Riot articles`);
  
  for (const article of articles) {
    try {
      console.log(`🔄 Processing Riot article: ${article.title.substring(0, 50)}...`);
      
      // Scrapear el contenido completo del artículo
      const fullArticle = await scrapeRiotArticle(article.url);
      
      if (!fullArticle || fullArticle.content.length < 200) {
        console.log(`⚠️ Skipping - insufficient content from ${article.url}`);
        continue;
      }

      // Determinar categoría basada en el contenido o tags
      let category: 'riot' | 'esports' | 'streamers' | 'patches' = 'riot';
      const lowerTitle = article.title.toLowerCase();
      const lowerContent = fullArticle.content.toLowerCase();
      
      if (lowerTitle.includes('patch') || lowerTitle.includes('update') || lowerContent.includes('patch notes')) {
        category = 'patches';
      } else if (lowerTitle.includes('esports') || lowerTitle.includes('worlds') || lowerTitle.includes('lcs') || lowerTitle.includes('lec')) {
        category = 'esports';
      } else if (lowerTitle.includes('champion') || lowerTitle.includes('skin') || lowerTitle.includes('event')) {
        category = 'riot';
      }

      // Mejorar con IA usando DeepSeek
      const enhanced = await enhanceArticleWithAI(
        fullArticle.content,
        fullArticle.title,
        category
      );

      // Insertar artículo en la base de datos
      await insertRiotArticle({
        title: enhanced.title,
        summary: enhanced.summary,
        content: enhanced.content,
        category,
        source: 'Riot Games',
        source_url: article.url,
        image_url: fullArticle.image || article.image,
        scraped_content: fullArticle.content.substring(0, 2000),
      });
      
      console.log(`✅ Riot article processed and saved: ${enhanced.title}`);
    } catch (error) {
      console.error(`❌ Error processing Riot article:`, error);
    }
  }
  
  console.log(`🎉 Background processing of Riot articles completed`);
}

/**
 * Inserta un artículo procesado en Supabase
 */
async function insertRiotArticle(article: ProcessedArticle) {
  const timestamp = Date.now();
  const uniqueId = `riot-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
  
  const articleData = {
    id: uniqueId,
    title: article.title,
    summary: article.summary,
    content: article.content,
    category: article.category,
    source: article.source,
    source_url: article.source_url,
    slug: generateSlug(article.title, uniqueId),
    image_url: article.image_url || null,
    scraped_content: article.scraped_content || null,
    date: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('news')
    .insert([articleData]);

  if (error) {
    console.error('Error inserting Riot article:', error);
    throw error;
  }
}

/**
 * Endpoint POST para scrapear noticias directamente desde Riot Games
 */
export async function POST(request: Request) {
  try {
    // Verificar autorización
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    const isVercelCron = request.headers.get('user-agent')?.includes('vercel-cron');
    
    if (!isVercelCron && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log(`🔥 Riot news scraping triggered at ${new Date().toISOString()}`);

    // Scrapear la página de noticias de Riot
    const articles = await scrapeRiotNewsPage();

    if (articles.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No articles found on Riot news page',
        found: 0,
      });
    }

    console.log(`📰 Found ${articles.length} articles from Riot Games`);

    // Responder inmediatamente
    const response = NextResponse.json({
      success: true,
      status: 'processing',
      message: 'Riot articles are being processed in the background',
      found: articles.length,
      articles: articles.map(a => ({ 
        title: a.title,
        url: a.url,
        category: a.category || 'riot'
      })),
    });

    // Procesar en segundo plano
    processRiotArticlesInBackground(articles).catch(error => {
      console.error('Background processing error:', error);
    });

    return response;
  } catch (error) {
    console.error('Error scraping Riot news:', error);
    return NextResponse.json(
      { 
        error: 'Failed to scrape Riot news', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

/**
 * Endpoint GET para verificar el estado
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/news/scrape-riot',
    description: 'Scrapes news directly from leagueoflegends.com/en-us/news/',
    method: 'POST',
    auth: 'Requires CRON_SECRET in Authorization header',
    process: 'Scrapes Riot news page → Gets full article content → Enhances with AI → Saves to Supabase',
    note: 'This is separate from the Perplexity-based news generation',
  });
}
