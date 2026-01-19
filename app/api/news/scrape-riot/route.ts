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
async function processOneRiotArticle(article: { title: string; url: string; image?: string }, index: number, total: number) {
  const startTime = Date.now();
  try {
    console.log(`🔄 [${index + 1}/${total}] Processing...`);
    
    // Timeout individual de 40 segundos por artículo (suficiente para scrape + AI + DB)
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout')), 40000)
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

      // Mejorar con IA - con retry si falla
      let enhanced;
      try {
        console.log(`   → Calling AI enhancement...`);
        enhanced = await enhanceArticleWithAI(
          fullArticle.content,
          fullArticle.title,
          category
        );
        console.log(`   ✓ AI enhancement successful`);
      } catch (aiError) {
        console.error(`   ⚠️ AI enhancement failed, using basic content:`, aiError);
        // Fallback: usar contenido básico sin IA
        enhanced = {
          title: fullArticle.title,
          summary: fullArticle.content.substring(0, 200) + '...',
          content: fullArticle.content,
        };
      }

      // Guardar
      console.log(`   → Saving to database...`);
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
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   ✅ [${index + 1}/${total}] Done in ${duration}s`);
    return true;
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.error(`   ❌ [${index + 1}/${total}] Failed after ${duration}s:`, error instanceof Error ? error.message : 'Unknown');
    return false;
  }
}

/**
 * Procesa artículos de Riot en segundo plano (secuencial para evitar saturación)
 */
async function processRiotArticlesInBackground(articles: { title: string; url: string; image?: string }[]) {
  console.log(`🚀 Processing ${articles.length} Riot articles sequentially`);
  const results = [];
  
  // Procesar uno por uno para tener mejor control
  for (let i = 0; i < articles.length; i++) {
    const result = await processOneRiotArticle(articles[i], i, articles.length);
    results.push(result);
  }
  
  const successCount = results.filter(r => r === true).length;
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

    // Interruptor global para desactivar scraping de noticias
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'Riot news scraping disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }

    // Obtener parámetros de la URL para paginación
    const url = new URL(request.url);
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const limit = parseInt(url.searchParams.get('limit') || '1'); // Cambiar a 1 artículo por batch

    console.log(`🔥 Riot news scraping triggered - Offset: ${offset}, Limit: ${limit}`);

    // Scrapear la página de noticias de Riot
    const articles = await scrapeRiotNewsPage();

    if (articles.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No articles found on Riot news page',
        found: 0,
      });
    }

    console.log(`📰 Found ${articles.length} articles total`);

    // Obtener el batch actual
    const articlesToProcess = articles.slice(offset, offset + limit);
    const hasMore = offset + limit < articles.length;
    
    if (articlesToProcess.length === 0) {
      return NextResponse.json({
        success: true,
        status: 'completed',
        message: 'All articles have been processed',
        total: articles.length,
        hasMore: false,
      });
    }

    console.log(`⚡ Processing articles ${offset + 1} to ${offset + articlesToProcess.length} of ${articles.length}`);

    // Procesar el batch actual
    try {
      await Promise.race([
        processRiotArticlesInBackground(articlesToProcess),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Overall timeout')), 50000)
        )
      ]);

      console.log(`✅ Batch completed successfully`);

      // Si hay más artículos, trigger the next batch
      if (hasMore) {
        const nextOffset = offset + limit;
        const baseUrl = url.origin + url.pathname;
        const nextUrl = `${baseUrl}?offset=${nextOffset}&limit=${limit}`;
        
        console.log(`🔄 Triggering next batch: offset=${nextOffset}`);
        
        // Llamar al siguiente batch en segundo plano (no esperamos respuesta)
        fetch(nextUrl, {
          method: 'POST',
          headers: {
            'Authorization': authHeader || '',
            'Content-Type': 'application/json',
          },
        }).catch(err => console.error('Error triggering next batch:', err));
      }

      return NextResponse.json({
        success: true,
        status: hasMore ? 'processing_more' : 'completed',
        message: `Processed ${articlesToProcess.length} articles`,
        processed: articlesToProcess.length,
        offset: offset,
        total: articles.length,
        hasMore: hasMore,
        nextOffset: hasMore ? offset + limit : null,
        articles: articlesToProcess.map(a => ({ 
          title: a.title.substring(0, 80),
          url: a.url,
        })),
      });
    } catch (error) {
      console.error('Processing error:', error);
      return NextResponse.json({
        success: false,
        message: 'Timeout or processing error',
        error: error instanceof Error ? error.message : 'Unknown',
        offset: offset,
      }, { status: 500 });
    }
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
    pagination: {
      note: 'Processes articles in batches to avoid timeout',
      params: {
        offset: 'Starting position (default: 0)',
        limit: 'Articles per batch (default: 2)',
      },
      example: 'POST /api/news/scrape-riot?offset=0&limit=2',
      autoChaining: 'Automatically triggers next batch if more articles exist',
    },
    note: 'This is separate from the Perplexity-based news generation',
  });
}
