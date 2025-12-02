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
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < articles.length; i++) {
    const article = articles[i];
    try {
      console.log(`🔄 [${i + 1}/${articles.length}] Processing: ${article.title.substring(0, 50)}...`);
      console.log(`   URL: ${article.url}`);
      
      // Scrapear el contenido completo del artículo
      console.log('   → Scraping full article...');
      const fullArticle = await scrapeRiotArticle(article.url);
      
      if (!fullArticle) {
        console.log(`   ⚠️ Scraping returned null, skipping`);
        failCount++;
        continue;
      }

      if (fullArticle.content.length < 200) {
        console.log(`   ⚠️ Content too short (${fullArticle.content.length} chars), skipping`);
        failCount++;
        continue;
      }

      console.log(`   ✓ Scraped ${fullArticle.content.length} characters`);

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

      console.log(`   → Category: ${category}`);

      // Mejorar con IA usando DeepSeek
      console.log('   → Enhancing with AI...');
      const enhanced = await enhanceArticleWithAI(
        fullArticle.content,
        fullArticle.title,
        category
      );

      console.log(`   ✓ AI enhancement complete`);

      // Insertar artículo en la base de datos
      console.log('   → Saving to database...');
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
      
      successCount++;
      console.log(`   ✅ SUCCESS! Saved: ${enhanced.title.substring(0, 60)}`);
    } catch (error) {
      failCount++;
      console.error(`   ❌ ERROR processing article:`, error);
      if (error instanceof Error) {
        console.error(`   Error message: ${error.message}`);
        console.error(`   Error stack: ${error.stack}`);
      }
    }
  }
  
  console.log(`🎉 Background processing completed!`);
  console.log(`   ✅ Success: ${successCount}`);
  console.log(`   ❌ Failed: ${failCount}`);
  console.log(`   📊 Total: ${articles.length}`);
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
