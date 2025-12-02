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
 * Procesa UN artículo individual de Riot
 */
async function processOneRiotArticle(article: any, index: number, total: number) {
  try {
    console.log(`🔄 [${index + 1}/${total}] ${article.title.substring(0, 50)}...`);
    
    // Timeout individual de 10 segundos por artículo
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Article timeout')), 10000)
    );
    
    const processPromise = (async () => {
      // Scrapear el contenido completo
      const fullArticle = await scrapeRiotArticle(article.url);
      
      if (!fullArticle || fullArticle.content.length < 200) {
        throw new Error('Insufficient content');
      }

      // Determinar categoría
      let category: 'riot' | 'esports' | 'streamers' | 'patches' = 'riot';
      const lower = (article.title + fullArticle.content).toLowerCase();
      
      if (lower.includes('patch')) category = 'patches';
      else if (lower.includes('esports') || lower.includes('worlds')) category = 'esports';

      // Mejorar con IA
      const enhanced = await enhanceArticleWithAI(
        fullArticle.content,
        fullArticle.title,
        category
      );

      // Guardar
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

      return true;
    })();

    await Promise.race([processPromise, timeoutPromise]);
    console.log(`   ✅ [${index + 1}/${total}] Saved`);
    return true;
  } catch (error) {
    console.error(`   ❌ [${index + 1}/${total}] Failed:`, error instanceof Error ? error.message : 'Unknown');
    return false;
  }
}

/**
 * Procesa artículos de Riot en segundo plano (paralelo)
 */
async function processRiotArticlesInBackground(articles: any[]) {
  console.log(`🚀 Processing ${articles.length} Riot articles in parallel`);
  
  // Procesar artículos en paralelo (máximo 3 a la vez para no saturar)
  const results = [];
  const batchSize = 3;
  
  for (let i = 0; i < articles.length; i += batchSize) {
    const batch = articles.slice(i, Math.min(i + batchSize, articles.length));
    const batchPromises = batch.map((article, idx) => 
      processOneRiotArticle(article, i + idx, articles.length)
    );
    
    const batchResults = await Promise.allSettled(batchPromises);
    results.push(...batchResults);
  }
  
  const successCount = results.filter(r => r.status === 'fulfilled' && r.value === true).length;
  const failCount = articles.length - successCount;
  
  console.log(`🎉 Complete! ✅ ${successCount} | ❌ ${failCount}`);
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

  console.log(`      → Inserting article with ID: ${uniqueId}`);
  console.log(`      → Slug: ${articleData.slug}`);

  const { data, error } = await supabase
    .from('news')
    .insert([articleData])
    .select();

  if (error) {
    console.error('      ❌ Supabase insert error:', error);
    console.error('      Error details:', JSON.stringify(error, null, 2));
    throw error;
  }

  console.log(`      ✓ Successfully inserted into database`);
  return data;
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
