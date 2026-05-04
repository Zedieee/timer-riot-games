# News creation service (extracted)

This file contains the news-creation code removed from the Next.js app so it can be moved to a separate Render service. Paths are preserved for easy rehydration.

## app/api/news/generate/route.ts

```ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeArticle, enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface GeneratedArticle {
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  source: string;
  sourceUrl: string;
  image_url?: string;
  scraped_content?: string;
}

// Función auxiliar para procesar artículos en segundo plano
async function processArticlesInBackground(articles: GeneratedArticle[]) {
  console.log(`🚀 Starting background processing of ${articles.length} articles`);
  
  for (const article of articles) {
    try {
      console.log(`🔄 Processing: ${article.title.substring(0, 50)}...`);
      
      // Scrape el contenido real del artículo
      const scraped = await scrapeArticle(article.sourceUrl);
      
      if (!scraped || scraped.content.length < 100) {
        console.log(`⚠️ Skipping - insufficient content, using original`);
        // Insertar artículo original sin scraping
        await insertArticle(article, null, null);
        continue;
      }

      // Mejorar con IA usando el contenido scrapeado
      const enhanced = await enhanceArticleWithAI(
        scraped.content,
        article.title,
        article.category
      );

      // Insertar artículo mejorado
      await insertArticle(
        article,
        enhanced,
        {
          image: scraped.image,
          scraped_content: scraped.content.substring(0, 2000),
        }
      );
      
      console.log(`✅ Article processed and saved`);
    } catch (error) {
      console.error(`❌ Error processing article:`, error);
      // Insertar el artículo original en caso de error
      try {
        await insertArticle(article, null, null);
      } catch (insertError) {
        console.error('Failed to insert fallback article:', insertError);
      }
    }
  }
  
  console.log(`🎉 Background processing completed`);
}

async function insertArticle(
  article: GeneratedArticle,
  enhanced: { title: string; summary: string; content: string } | null,
  extras: { image?: string; scraped_content?: string } | null
) {
  const timestamp = Date.now();
  const uniqueId = `${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
  
  const articleData = {
    id: uniqueId,
    title: enhanced?.title || article.title,
    summary: enhanced?.summary || article.summary,
    content: enhanced?.content || article.content,
    category: article.category,
    source: article.source,
    source_url: article.sourceUrl,
    slug: generateSlug(enhanced?.title || article.title, uniqueId),
    image_url: extras?.image || null,
    scraped_content: extras?.scraped_content || null,
    date: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('news')
    .insert([articleData]);

  if (error) throw error;
}

async function searchRealNews(query: string, category: string): Promise<GeneratedArticle[]> {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  
  if (!apiKey) {
    throw new Error('Perplexity API key not configured');
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'You are a League of Legends news aggregator. Search for REAL, RECENT news and return them in JSON format with actual source URLs.'
          },
          {
            role: 'user',
            content: `Search for the latest 1 real League of Legends news article about: ${query}

IMPORTANT: 
- Search ONLY for news published TODAY (${new Date().toISOString().split('T')[0]})
- If no news from today, search for yesterday's news
- Include the ACTUAL source URL where the news was published
- Return ONLY a valid JSON array with this structure:

[
  {
    "title": "Exact article title from the source",
    "summary": "Brief summary in 1-2 sentences",
    "content": "Detailed content (150-250 words) based on the real article",
    "category": "${category}",
    "source": "Source name (e.g., Riot Games, Lolesports, Dexerto, Dot Esports)",
    "sourceUrl": "https://actual-url-of-the-article.com"
  }
]

If no recent news found, return an empty array [].`
          }
        ],
        temperature: 0.2,
        max_tokens: 800,
      }),
    });

    if (!response.ok) {
      console.error(`Perplexity API error: ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '[]';
    
    // Limpiar y parsear el JSON
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const articles = JSON.parse(cleanContent);

    return articles;
  } catch (error) {
    console.error('Perplexity search error:', error);
    return [];
  }
}

export async function POST(request: Request) {
  try {
    // Interruptor para desactivar el cron sin desplegar
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'News cron disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }
    // Verificar si es un cron de Vercel o una llamada manual
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    const isVercelCron = request.headers.get('user-agent')?.includes('vercel-cron');
    
    // Permitir: Vercel Cron automático O requests con el secret correcto
    if (!isVercelCron && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log(`🤖 News generation triggered by: ${isVercelCron ? 'Vercel Cron' : 'Manual'} at ${new Date().toISOString()}`);

    console.log('🗞️ Searching for real League of Legends news...');

    // Buscar noticias reales por categoría (menos categorías para ahorrar CPU)
    const categories = [
      { query: 'Riot Games official announcements and updates', category: 'riot' },
      { query: 'League of Legends patch notes champion updates', category: 'patches' },
    ];

    const newsPromises = categories.map(({ query, category }) => 
      searchRealNews(query, category)
    );
    
    const newsResults = await Promise.all(newsPromises);
    const newArticles = newsResults.flat().filter(article => article && article.title);

    console.log(`📰 Found ${newArticles.length} articles`);

    if (newArticles.length === 0) {
      throw new Error('No articles generated');
    }

    // Eliminar noticias antiguas (más de 30 días)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    await supabase
      .from('news')
      .delete()
      .lt('date', thirtyDaysAgo.toISOString());

    console.log('🗑️ Cleaned up old news');

    // Responder inmediatamente y procesar en segundo plano
    const response = NextResponse.json({
      success: true,
      status: 'processing',
      message: 'Articles are being processed in the background',
      found: newArticles.length,
      articles: newArticles.map(a => ({ 
        title: a.title, 
        category: a.category,
        source: a.source 
      })),
    });

    // Iniciar procesamiento en segundo plano (no await)
    processArticlesInBackground(newArticles).catch(error => {
      console.error('Background processing error:', error);
    });

    return response;
  } catch (error) {
    console.error('Error generating news:', error);
    return NextResponse.json(
      { error: 'Failed to generate news', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
```

## app/api/news/generate/list/route.ts

```ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface PerplexityArticle {
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  source: string;
  sourceUrl: string;
}

async function searchRealNews(query: string, category: string): Promise<PerplexityArticle[]> {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  
  if (!apiKey) {
    throw new Error('Perplexity API key not configured');
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'You are a League of Legends news aggregator. Search for REAL, RECENT news and return them in JSON format with actual source URLs.'
          },
          {
            role: 'user',
            content: `Search for the latest 2 real League of Legends news articles about: ${query}

IMPORTANT: 
- Search ONLY for news published TODAY (${new Date().toISOString().split('T')[0]})
- If no news from today, search for yesterday's news
- Include the ACTUAL source URL where the news was published
- Return ONLY a valid JSON array with this structure:

[
  {
    "title": "Exact article title from the source",
    "summary": "Brief summary in 1-2 sentences",
    "content": "Detailed content (150-250 words) based on the real article",
    "category": "${category}",
    "source": "Source name (e.g., Riot Games, Lolesports, Dexerto, Dot Esports)",
    "sourceUrl": "https://actual-url-of-the-article.com"
  }
]

If no recent news found, return an empty array [].`
          }
        ],
        temperature: 0.2,
        max_tokens: 1500,
        return_citations: true,
      }),
    });

    if (!response.ok) {
      console.error(`Perplexity API error: ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '[]';
    
    // Limpiar y parsear el JSON
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const articles = JSON.parse(cleanContent);

    return articles;
  } catch (error) {
    console.error('Perplexity search error:', error);
    return [];
  }
}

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

    console.log(`🔍 Starting Perplexity news search at ${new Date().toISOString()}`);

    // Buscar noticias reales por categoría
    const categories = [
      { query: 'Riot Games official announcements and updates', category: 'riot' },
      { query: 'League of Legends esports tournaments matches LCS LEC Worlds', category: 'esports' },
      { query: 'League of Legends streamers content creators', category: 'streamers' },
      { query: 'League of Legends patch notes champion updates', category: 'patches' },
    ];

    const newsPromises = categories.map(({ query, category }) => 
      searchRealNews(query, category as 'riot' | 'esports' | 'streamers' | 'patches')
    );
    
    const newsResults = await Promise.all(newsPromises);
    const articles = newsResults.flat().filter(article => article && article.title);

    console.log(`📰 Found ${articles.length} articles from Perplexity`);

    return NextResponse.json({
      success: true,
      count: articles.length,
      articles: articles,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error searching news:', error);
    return NextResponse.json(
      { error: 'Failed to search news', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
```

## app/api/news/generate/process/route.ts

```ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeArticle, enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';
import { uploadImageToCloudinary, generateImagePublicId, isCloudinaryConfigured } from '@/lib/cloudinary';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ProcessArticleRequest {
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  source: string;
  sourceUrl: string;
}

export async function POST(request: Request) {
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

    // Interruptor global para desactivar procesamiento de noticias generadas
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'Generated news processing disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }

    const article: ProcessArticleRequest = await request.json();
    
    console.log(`\n🔄 Processing article: ${article.title.substring(0, 60)}...`);
    console.log(`📍 Source: ${article.source}`);
    console.log(`🔗 URL: ${article.sourceUrl}`);

    let finalArticle = {
      title: article.title,
      summary: article.summary,
      content: article.content,
      image_url: null as string | null,
      scraped_content: null as string | null,
    };

    try {
      // Intentar scrapear el contenido real
      console.log(`🕷️ Scraping article...`);
      const scraped = await scrapeArticle(article.sourceUrl);
      
      if (scraped && scraped.content.length >= 100) {
        console.log(`✅ Scraped ${scraped.content.length} chars (${Math.round(scraped.content.length / 5)} words)`);
        
        // Mejorar con IA
        console.log(`🤖 Enhancing with DeepSeek AI...`);
        const enhanced = await enhanceArticleWithAI(
          scraped.content,
          article.title,
          article.category
        );

        if (enhanced) {
          console.log(`✅ AI enhanced: ${enhanced.content.length} chars (${Math.round(enhanced.content.length / 5)} words)`);
          console.log(`📝 New title: ${enhanced.title.substring(0, 60)}...`);
          
          finalArticle = {
            title: enhanced.title,
            summary: enhanced.summary,
            content: enhanced.content,
            image_url: scraped.image || null,
            scraped_content: scraped.content.substring(0, 3000),
          };
        } else {
          console.log(`⚠️ AI enhancement failed, formatting scraped content...`);
          // Fallback: usar contenido scrapeado formateado
          const paragraphs = scraped.content
            .split('\n')
            .filter(p => p.trim().length > 0)
            .map(p => `<p>${p.trim()}</p>`)
            .join('\n');
          
          finalArticle = {
            title: article.title,
            summary: article.summary,
            content: paragraphs || article.content,
            image_url: scraped.image || null,
            scraped_content: scraped.content.substring(0, 3000),
          };
        }
      } else {
        console.log(`⚠️ Insufficient scraped content (${scraped?.content.length || 0} chars), using Perplexity content`);
      }
    } catch (scrapeError) {
      console.error(`❌ Scraping/AI error:`, scrapeError);
      console.log(`⚠️ Using original Perplexity content as fallback`);
    }

    // Subir imagen a Cloudinary (si está configurado y hay imagen)
    let cloudinaryImageUrl = finalArticle.image_url;
    
    if (cloudinaryImageUrl && isCloudinaryConfigured()) {
      console.log(`📸 Uploading image to Cloudinary...`);
      const tempSlug = generateSlug(finalArticle.title, `temp-${Date.now()}`);
      const publicId = generateImagePublicId(tempSlug);
      
      const uploadedUrl = await uploadImageToCloudinary(
        cloudinaryImageUrl,
        'lol-news/perplexity',
        publicId
      );
      
      if (uploadedUrl) {
        cloudinaryImageUrl = uploadedUrl;
      }
    }

    // Guardar en Supabase
    const timestamp = Date.now();
    const uniqueId = `${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
    
    const articleData = {
      id: uniqueId,
      title: finalArticle.title,
      summary: finalArticle.summary,
      content: finalArticle.content,
      category: article.category,
      source: article.source,
      source_url: article.sourceUrl,
      slug: generateSlug(finalArticle.title, uniqueId),
      image_url: cloudinaryImageUrl,
      scraped_content: finalArticle.scraped_content,
      date: new Date().toISOString(),
    };

    console.log(`💾 Saving to database...`);
    const { error } = await supabase
      .from('news')
      .insert([articleData]);

    if (error) {
      console.error(`❌ Database error:`, error);
      throw error;
    }

    console.log(`✅ Article saved successfully!`);

    // Auto-share a Twitter (sin esperar, no bloquear respuesta)
    fetch('https://endofseasontracker.com/api/social/auto-share', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: finalArticle.title,
        slug: articleData.slug,
        category: article.category,
        summary: finalArticle.summary,
      }),
    }).catch(error => {
      console.error('⚠️ Auto-share failed (non-blocking):', error);
    });

    return NextResponse.json({
      success: true,
      article: {
        id: uniqueId,
        title: finalArticle.title,
        slug: articleData.slug,
        category: article.category,
      },
    });
  } catch (error) {
    console.error('❌ Error processing article:', error);
    return NextResponse.json(
      { error: 'Failed to process article', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
```

## app/api/news/cleanup/route.ts

```ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const maxDuration = 10;

export async function DELETE(request: Request) {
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

    console.log('🗑️ Starting cleanup of old news...');

    // Eliminar noticias antiguas (más de 30 días)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { data, error } = await supabase
      .from('news')
      .delete()
      .lt('date', thirtyDaysAgo.toISOString())
      .select('id');

    if (error) {
      console.error('❌ Cleanup error:', error);
      throw error;
    }

    const deletedCount = data?.length || 0;
    console.log(`✅ Deleted ${deletedCount} old articles`);

    return NextResponse.json({
      success: true,
      deleted: deletedCount,
      cutoff_date: thirtyDaysAgo.toISOString(),
    });
  } catch (error) {
    console.error('Error during cleanup:', error);
    return NextResponse.json(
      { error: 'Failed to cleanup old news', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
```

## app/api/news/scrape-riot/route.ts

```ts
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
```

## app/api/news/scrape-riot/list/route.ts

```ts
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
```

## app/api/news/scrape-riot/process/route.ts

```ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeRiotArticle } from '@/lib/riot-news-scraper';
import { enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';
import { uploadImageToCloudinary, generateImagePublicId, isCloudinaryConfigured } from '@/lib/cloudinary';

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

  console.log(`   → Inserting: ${articleData.slug}`);

  const { data, error } = await supabase
    .from('news')
    .insert([articleData])
    .select();

  if (error) {
    console.error('   ❌ Supabase error:', error);
    throw error;
  }

  console.log(`   ✓ Saved to database`);
  
  // Devolver datos con slug para auto-share
  return { data, slug: articleData.slug };
}

/**
 * Endpoint para procesar UN artículo individual
 * Recibe URL, title, image via POST body
 */
export async function POST(request: Request) {
  const startTime = Date.now();
  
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

    // Interruptor global para desactivar scraping de noticias
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'Riot single-article processing disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }

    const body = await request.json();
    const { url, title, image, category: suggestedCategory } = body;

    if (!url || !title) {
      return NextResponse.json(
        { error: 'Missing required fields: url, title' },
        { status: 400 }
      );
    }

    console.log(`\n🔄 Processing article: ${title.substring(0, 60)}...`);
    console.log(`   URL: ${url}`);

    // 1. Scrapear contenido completo
    console.log(`   → Scraping full article...`);
    const fullArticle = await scrapeRiotArticle(url);
    
    if (!fullArticle || fullArticle.content.length < 200) {
      console.log(`   ⚠️ Insufficient content (${fullArticle?.content.length || 0} chars)`);
      return NextResponse.json({
        success: false,
        message: 'Insufficient content scraped',
        url,
      }, { status: 400 });
    }

    console.log(`   ✓ Scraped ${fullArticle.content.length} characters`);

    // 2. Determinar categoría (validar que sea una de las permitidas)
    const validCategories = ['riot', 'esports', 'streamers', 'patches'] as const;
    type ValidCategory = typeof validCategories[number];
    
    let category: ValidCategory = 'riot'; // Default
    
    // Si viene una categoría sugerida, validar que sea válida
    if (suggestedCategory && validCategories.includes(suggestedCategory as ValidCategory)) {
      category = suggestedCategory as ValidCategory;
    }
    
    // Detectar categoría automáticamente basado en contenido
    const lower = (title + fullArticle.content).toLowerCase();
    
    if (lower.includes('patch') || lower.includes('update') || lower.includes('balance')) {
      category = 'patches';
    } else if (lower.includes('esports') || lower.includes('worlds') || lower.includes('lcs') || lower.includes('lec') || lower.includes('tournament')) {
      category = 'esports';
    } else if (lower.includes('streamer') || lower.includes('content creator') || lower.includes('twitch')) {
      category = 'streamers';
    }

    console.log(`   → Category: ${category}${suggestedCategory && suggestedCategory !== category ? ` (suggested was: ${suggestedCategory})` : ''}`);

    // 3. Mejorar con IA (con fallback)
    let enhanced;
    try {
      console.log(`   → Enhancing with AI (${fullArticle.content.length} chars, ${fullArticle.content.split(' ').length} words)...`);
      enhanced = await enhanceArticleWithAI(
        fullArticle.content,
        fullArticle.title,
        category
      );
      console.log(`   ✓ AI enhancement complete - Generated ${enhanced.content.length} chars`);
      console.log(`   ✓ Title: "${enhanced.title.substring(0, 60)}..."`);
    } catch (aiError) {
      console.error(`   ⚠️ AI failed, using scraped content:`, aiError instanceof Error ? aiError.message : 'Unknown');
      // Fallback: formatear el contenido scrapeado de forma básica
      const paragraphs = fullArticle.content.split('\n\n').filter(p => p.length > 50);
      enhanced = {
        title: fullArticle.title,
        summary: paragraphs[0]?.substring(0, 250) + '...' || fullArticle.content.substring(0, 250) + '...',
        content: paragraphs.join('\n\n') || fullArticle.content,
      };
    }

    // 4. Subir imagen a Cloudinary (si está configurado)
    let finalImageUrl = fullArticle.image || image;
    
    if (finalImageUrl && isCloudinaryConfigured()) {
      console.log(`   📸 Processing image...`);
      const tempSlug = generateSlug(enhanced.title, `temp-${Date.now()}`);
      const publicId = generateImagePublicId(tempSlug);
      
      const cloudinaryUrl = await uploadImageToCloudinary(
        finalImageUrl,
        'lol-news/riot',
        publicId
      );
      
      if (cloudinaryUrl) {
        finalImageUrl = cloudinaryUrl;
      }
    }

    // 5. Guardar en base de datos
    console.log(`   → Saving to database...`);
    const { slug } = await insertRiotArticle({
      title: enhanced.title,
      summary: enhanced.summary,
      content: enhanced.content,
      category,
      source: 'Riot Games',
      source_url: url,
      image_url: finalImageUrl,
      scraped_content: fullArticle.content.substring(0, 3000), // Guardar más contenido original
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   ✅ SUCCESS in ${duration}s`);

    // Auto-share a Twitter (sin esperar, no bloquear respuesta)
    fetch('https://endofseasontracker.com/api/social/auto-share', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: enhanced.title,
        slug: slug,
        category: category,
        summary: enhanced.summary,
      }),
    }).catch(error => {
      console.error('⚠️ Auto-share failed (non-blocking):', error);
    });

    return NextResponse.json({
      success: true,
      message: 'Article processed and saved',
      article: {
        title: enhanced.title,
        category,
        duration: `${duration}s`,
      },
    });
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.error(`   ❌ Error after ${duration}s:`, error);
    
    return NextResponse.json(
      { 
        error: 'Failed to process article', 
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: `${duration}s`,
      },
      { status: 500 }
    );
  }
}

/**
 * Endpoint GET para info
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/news/scrape-riot/process',
    description: 'Processes a single Riot article',
    method: 'POST',
    body: {
      url: 'Article URL (required)',
      title: 'Article title (required)',
      image: 'Article image URL (optional)',
      category: 'Suggested category (optional)',
    },
    process: 'Scrapes article → Enhances with AI → Saves to Supabase',
    note: 'Designed to be called from GitHub Actions workflow',
  });
}
```

## lib/scraper.ts

```ts
import * as cheerio from 'cheerio';
import axios from 'axios';

export interface ScrapedContent {
  title: string;
  content: string;
  image?: string;
  author?: string;
  date?: string;
}

export async function scrapeArticle(url: string): Promise<ScrapedContent | null> {
  try {
    console.log(`🔍 Scraping: ${url}`);
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      },
      timeout: 8000, // Reducido a 8 segundos
      maxRedirects: 3,
    });

    const $ = cheerio.load(response.data);

    // Remover elementos no deseados
    $('script, style, nav, header, footer, iframe, .advertisement, .ad').remove();

    // Intentar extraer la imagen principal
    let image = $('meta[property="og:image"]').attr('content') ||
                $('meta[name="twitter:image"]').attr('content') ||
                $('article img').first().attr('src') ||
                $('.post-thumbnail img').attr('src') ||
                $('.featured-image img').attr('src');

    // Intentar extraer el título
    let title = $('meta[property="og:title"]').attr('content') ||
                $('h1').first().text().trim() ||
                $('title').text().trim();

    // Intentar extraer el autor
    let author = $('meta[name="author"]').attr('content') ||
                 $('.author-name').text().trim() ||
                 $('[rel="author"]').text().trim();

    // Intentar extraer la fecha
    let date = $('meta[property="article:published_time"]').attr('content') ||
               $('time').attr('datetime') ||
               $('.publish-date').text().trim();

    // Intentar extraer el contenido del artículo
    let content = '';
    const selectors = [
      'article',
      '.article-content',
      '.post-content',
      '.entry-content',
      '.content',
      'main article',
      '.article-body',
    ];

    for (const selector of selectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text().trim();
        if (content.length > 200) break;
      }
    }

    // Si no encontramos contenido con los selectores, intentar con párrafos
    if (!content || content.length < 200) {
      const paragraphs = $('p');
      const texts: string[] = [];
      paragraphs.each((_, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 50) {
          texts.push(text);
        }
      });
      content = texts.join('\n\n');
    }

    if (!content || content.length < 100) {
      console.log('⚠️ Contenido insuficiente extraído');
      return null;
    }

    // Limpiar el contenido
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim()
      .substring(0, 5000); // Limitar a 5000 caracteres

    console.log(`✅ Scraping exitoso: ${content.length} caracteres`);

    return {
      title: title || 'Untitled',
      content,
      image,
      author,
      date,
    };
  } catch (error) {
    console.error(`❌ Error scraping ${url}:`, error);
    return null;
  }
}

export async function enhanceArticleWithAI(
  scrapedContent: string,
  originalTitle: string,
  category: string
): Promise<{ title: string; content: string; summary: string }> {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    throw new Error('DeepSeek API key not configured');
  }

  try {
    // Timeout de 20 segundos para la llamada a DeepSeek
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: `You are an experienced League of Legends blogger who writes engaging, well-formatted HTML articles for a gaming blog.

Your writing style:
- Professional yet conversational
- Enthusiastic about League of Legends
- Detail-oriented with proper HTML formatting
- Use inline styles for beautiful presentation
- Structure content clearly with semantic HTML

Your goal is to create visually appealing, SEO-optimized blog posts in HTML format.`
          },
          {
            role: 'user',
            content: `Write a professional blog post about this League of Legends news:

SOURCE CONTENT:
${scrapedContent.substring(0, 4000)}

METADATA:
- Original Title: ${originalTitle}
- Category: ${category}

CREATE:
1. **SEO-Friendly Title**: Catchy and engaging
2. **Summary**: 2-3 compelling sentences
3. **HTML Content (500-800 words)** with inline styles:

USE THIS HTML STRUCTURE WITH INLINE STYLES:

<div style="color: #A09B8C; line-height: 1.75;">
  <p style="margin-bottom: 1.5rem; font-size: 1rem;">Opening paragraph with context...</p>
  
  <h2 style="color: #F0E6D2; font-size: 1.75rem; font-weight: 700; margin-top: 2.5rem; margin-bottom: 1rem; letter-spacing: -0.025em;">Section Title</h2>
  
  <p style="margin-bottom: 1.5rem;">Content with <strong style="color: #F0E6D2; font-weight: 600;">important emphasis</strong> and <em style="color: #C8AA6E; font-style: italic;">game terms</em>.</p>
  
  <ul style="list-style-type: disc; margin-bottom: 1.5rem; padding-left: 2rem;">
    <li style="margin-bottom: 0.5rem;">Feature or change</li>
    <li style="margin-bottom: 0.5rem;">Another point</li>
  </ul>
  
  <p style="margin-bottom: 1.5rem;">More paragraphs...</p>
</div>

REQUIREMENTS:
✅ Use inline styles (style="...") on EVERY element
✅ Color scheme: text #A09B8C, headings #F0E6D2, emphasis #C8AA6E
✅ Well-structured with h2 headings for sections
✅ Use <strong> for key points, <em> for game terms
✅ Include <ul>/<li> for lists when appropriate
✅ 500-800 words, informative and engaging
✅ Professional tone, blog-style (not press release)

Return ONLY valid JSON:
{
  "title": "SEO-optimized title",
  "summary": "2-3 sentence hook",
  "content": "<div style=\"...\">Full HTML with inline styles</div>"
}

IMPORTANT: The 'content' field must be a complete HTML string with ALL inline styles applied.`
          }
        ],
        temperature: 0.7,
        max_tokens: 2500,
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '{}';
    
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const result = JSON.parse(cleanContent);

    return {
      title: result.title || originalTitle,
      summary: result.summary || '',
      content: result.content || scrapedContent.substring(0, 1000),
    };
  } catch (error) {
    console.error('AI enhancement error:', error);
    return {
      title: originalTitle,
      summary: scrapedContent.substring(0, 200) + '...',
      content: scrapedContent.substring(0, 1000),
    };
  }
}
```

## lib/riot-news-scraper.ts

```ts
import * as cheerio from 'cheerio';
import axios from 'axios';

export interface RiotNewsArticle {
  title: string;
  url: string;
  description: string;
  image?: string;
  category?: string;
  date?: string;
}

/**
 * Normaliza categorías de Riot a las permitidas en la DB
 */
function normalizeCategory(rawCategory: string | undefined): 'riot' | 'esports' | 'streamers' | 'patches' | undefined {
  if (!rawCategory) return undefined;
  
  const lower = rawCategory.toLowerCase();
  
  // Mapeo de categorías de Riot a nuestras categorías
  if (lower.includes('game update') || lower.includes('announcement') || lower.includes('dev')) {
    return 'riot';
  }
  if (lower.includes('esport') || lower.includes('competitive')) {
    return 'esports';
  }
  if (lower.includes('patch') || lower.includes('balance')) {
    return 'patches';
  }
  if (lower.includes('community') || lower.includes('creator')) {
    return 'streamers';
  }
  
  // Por defecto, artículos de Riot
  return 'riot';
}

/**
 * Verifica si una fecha es del día actual
 */
function isToday(dateString: string): boolean {
  if (!dateString) return false;
  
  try {
    const articleDate = new Date(dateString);
    const today = new Date();
    
    return (
      articleDate.getFullYear() === today.getFullYear() &&
      articleDate.getMonth() === today.getMonth() &&
      articleDate.getDate() === today.getDate()
    );
  } catch {
    return false;
  }
}

/**
 * Intenta extraer fecha de diferentes formatos
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseArticleDate($article: any): string | undefined {
  // Riot Games usa <time datetime> en [data-testid="card-date"]
  const cardDatetime = $article.find('[data-testid="card-date"] time').attr('datetime');
  if (cardDatetime) return cardDatetime;
  
  // Formato ISO en <time datetime> (genérico)
  const datetime = $article.find('time').attr('datetime');
  if (datetime) return datetime;
  
  // Meta tags
  const metaDate = $article.find('meta[property="article:published_time"]').attr('content');
  if (metaDate) return metaDate;
  
  // Texto de fecha (intentar parsear)
  const dateText = $article.find('.date, [class*="date"], .published, [class*="publish"], [data-testid*="date"]').first().text().trim();
  if (dateText) {
    // Buscar patrones comunes: "Dec 3, 2025", "3/12/2025", "2025-12-03"
    try {
      const date = new Date(dateText);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    } catch {
      // Ignorar si no se puede parsear
    }
  }
  
  return undefined;
}

/**
 * Scrapea la página oficial de noticias de League of Legends
 * https://www.leagueoflegends.com/en-us/news/
 */
export async function scrapeRiotNewsPage(): Promise<RiotNewsArticle[]> {
  try {
    console.log('🔍 Scraping Riot Games news page...');
    
    const response = await axios.get('https://www.leagueoflegends.com/en-us/news/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      timeout: 15000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(response.data);
    const articles: RiotNewsArticle[] = [];

    // Riot Games usa diferentes estructuras dependiendo de cómo cargue el contenido
    // Vamos a intentar múltiples selectores para capturar los artículos
    
    // Selector 1: Links con data-testid="articlefeaturedcard-component" (estructura principal de Riot)
    $('a[data-testid="articlefeaturedcard-component"]').each((_, element) => {
      const $link = $(element);
      
      const url = $link.attr('href') || '';
      const ariaLabel = $link.attr('aria-label') || '';
      
      const title = $link.find('[data-testid="card-title"]').first().text().trim() || ariaLabel;
      
      const description = $link.find('[data-testid="card-description"]').first().text().trim() || '';
      
      const image = $link.find('[data-testid="card-image"] img').first().attr('src') || 
                    $link.find('img').first().attr('src') || '';
      
      const category = $link.find('[data-testid="card-category"]').first().text().trim() || '';
      
      const date = parseArticleDate($link);

      if (title && url) {
        articles.push({
          title,
          url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
          description,
          image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
          category: normalizeCategory(category),
          date,
        });
      }
    });

    // Selector 2: Artículos genéricos (fallback)
    if (articles.length === 0) {
      $('article').each((_, element) => {
        const $article = $(element);
        
        const title = $article.find('h2, h3, h4, .article-title, [class*="title"]').first().text().trim() ||
                      $article.find('a').first().attr('title') || '';
        
        const url = $article.find('a').first().attr('href') || '';
        
        const description = $article.find('p, .description, [class*="description"], [class*="excerpt"]').first().text().trim() || '';
        
        const image = $article.find('img').first().attr('src') || 
                      $article.find('img').first().attr('data-src') ||
                      $article.find('[style*="background-image"]').first().css('background-image')?.match(/url\(['"]?([^'"]+)['"]?\)/)?.[1] || '';
        
        const category = $article.find('.category, [class*="category"], [class*="tag"]').first().text().trim() || '';
        
        const date = parseArticleDate($article);

        if (title && url) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description,
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
            category: normalizeCategory(category),
            date,
          });
        }
      });
    }

    // Selector 3: Cards o grid items (fallback adicional)
    if (articles.length === 0) {
      $('[data-testid="card"], .card, .news-card, [class*="card"], [class*="item"]').each((_, element) => {
        const $card = $(element);
        
        // Buscar el link padre si existe
        const $link = $card.closest('a').length > 0 ? $card.closest('a') : $card.find('a').first();
        
        const title = $card.find('[data-testid="card-title"]').first().text().trim() ||
                      $card.find('h2, h3, h4, .title, [class*="title"]').first().text().trim() ||
                      $link.attr('aria-label') ||
                      $link.attr('title') || '';
        
        const url = $link.attr('href') || '';
        
        const description = $card.find('[data-testid="card-description"]').first().text().trim() ||
                           $card.find('p, .description, [class*="description"]').first().text().trim() || '';
        
        const image = $card.find('[data-testid="card-image"] img').first().attr('src') ||
                      $card.find('img').first().attr('src') || 
                      $card.find('img').first().attr('data-src') || '';
        
        const category = $card.find('[data-testid="card-category"]').first().text().trim() ||
                        $card.find('.category, [class*="category"]').first().text().trim() || '';
        
        const date = parseArticleDate($card);

        if (title && url) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description,
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
            category: normalizeCategory(category),
            date,
          });
        }
      });
    }

    // Selector 4: Links con imágenes (último fallback)
    if (articles.length === 0) {
      $('a[href*="/news/"]').each((_, element) => {
        const $link = $(element);
        const url = $link.attr('href') || '';
        
        if (!url || url === '/en-us/news/' || url === '/news/') return;
        
        const title = $link.find('h2, h3, h4').text().trim() ||
                      $link.attr('title') ||
                      $link.text().trim();
        
        const image = $link.find('img').first().attr('src') || 
                      $link.find('img').first().attr('data-src') || '';
        
        if (title && title.length > 10) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description: '',
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
          });
        }
      });
    }

    // Eliminar duplicados basados en URL
    const uniqueArticles = articles.reduce((acc, article) => {
      if (!acc.find(a => a.url === article.url)) {
        acc.push(article);
      }
      return acc;
    }, [] as RiotNewsArticle[]);

    console.log(`📰 Found ${uniqueArticles.length} total articles`);
    
    // Filtrar solo noticias del día actual
    const todayArticles = uniqueArticles.filter(article => {
      if (!article.date) {
        console.log(`   ⚠️ Skipping "${article.title.substring(0, 50)}..." (no date found)`);
        return false;
      }
      
      const today = isToday(article.date);
      if (!today) {
        console.log(`   ⏭️ Skipping "${article.title.substring(0, 50)}..." (date: ${article.date.substring(0, 10)})`);
      } else {
        console.log(`   ✅ Today's article: "${article.title.substring(0, 50)}..."`);
      }
      
      return today;
    });
    
    console.log(`✅ Filtered to ${todayArticles.length} articles from TODAY (${new Date().toISOString().split('T')[0]})`);
    
    return todayArticles;
  } catch (error) {
    console.error('❌ Error scraping Riot news page:', error);
    return [];
  }
}

/**
 * Scrapea el contenido completo de un artículo individual de Riot
 */
export async function scrapeRiotArticle(url: string): Promise<{
  title: string;
  content: string;
  image?: string;
  author?: string;
  date?: string;
} | null> {
  try {
    console.log(`      🔍 Fetching URL: ${url}`);
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      timeout: 5000, // Reducido a 5 segundos
      maxRedirects: 2,
    });

    console.log(`      ✓ HTTP ${response.status}`);

    const $ = cheerio.load(response.data);

    // Remover elementos no deseados
    $('script, style, nav, header, footer, iframe, .advertisement, .ad, .social-share').remove();

    // Extraer título
    const title = $('h1').first().text().trim() ||
                  $('meta[property="og:title"]').attr('content') ||
                  $('title').text().trim();

    // Extraer imagen principal
    const image = $('meta[property="og:image"]').attr('content') ||
                  $('.article-image img, .featured-image img').first().attr('src') ||
                  $('article img').first().attr('src');

    // Extraer autor
    const author = $('.author-name, .by-author, [class*="author"]').text().trim() ||
                   $('meta[name="author"]').attr('content') ||
                   'Riot Games';

    // Extraer fecha
    const date = $('time').attr('datetime') ||
                 $('.publish-date, [class*="date"]').first().text().trim() ||
                 $('meta[property="article:published_time"]').attr('content');

    // Extraer contenido
    let content = '';
    const contentSelectors = [
      'article .content',
      'article .article-content',
      '.article-body',
      'article',
      'main article',
      '.post-content',
    ];

    for (const selector of contentSelectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text().trim();
        if (content.length > 300) break;
      }
    }

    // Si no encontramos suficiente contenido, extraer todos los párrafos
    if (!content || content.length < 300) {
      const paragraphs: string[] = [];
      $('p').each((_, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 50) {
          paragraphs.push(text);
        }
      });
      content = paragraphs.join('\n\n');
    }

    if (!content || content.length < 200) {
      console.log(`      ⚠️ Insufficient content: ${content?.length || 0} characters (need 200+)`);
      return null;
    }

    // Limpiar el contenido - aumentar a 5000 chars para mejor calidad
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim()
      .substring(0, 5000); // Más contenido = mejor blog

    console.log(`      ✓ Extracted: ${content.length} chars, ${content.split(' ').length} words`);

    return {
      title,
      content,
      image: image?.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
      author,
      date,
    };
  } catch (error) {
    console.error(`      ❌ Scraping error:`, error instanceof Error ? error.message : error);
    return null;
  }
}
```

## .github/workflows/news-cron.yml

```yaml
name: Generate Daily News (Perplexity)

on:
  schedule:
    - cron: '0 14 * * *'  # 8 AM CST (UTC-6)
  workflow_dispatch:

jobs:
  generate-news:
    runs-on: ubuntu-latest
    
    steps:
      - name: Call News Generation API
        run: |
          echo "Starting news generation..."
          
          # 1. Get list of articles
          HTTP_CODE=$(curl -X GET "https://endofseasontracker.com/api/news/generate/list" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            -o articles.json \
            -w "%{http_code}")
          
          if [ $HTTP_CODE -ne 200 ]; then
            echo "Failed to get articles list. HTTP code: $HTTP_CODE"
            cat articles.json
            exit 1
          fi
          
          # Count articles
          ARTICLES_COUNT=$(jq '.articles | length' articles.json)
          echo "Found $ARTICLES_COUNT articles"
          
          if [ $ARTICLES_COUNT -eq 0 ]; then
            echo "No articles found. Exiting."
            exit 0
          fi
          
          # 2. Cleanup old news
          echo "Cleaning up old news..."
          curl -X DELETE "https://endofseasontracker.com/api/news/cleanup" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
          
          # 3. Process each article
          echo "Processing articles..."
          for i in $(seq 0 $(($ARTICLES_COUNT - 1))); do
            echo "Processing article $((i+1))/$ARTICLES_COUNT..."
            
            ARTICLE=$(jq ".articles[$i]" articles.json)
            
            RESPONSE=$(curl -X POST "https://endofseasontracker.com/api/news/generate/process" \
              -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
              -H "Content-Type: application/json" \
              -d "$ARTICLE")
            
            echo "Response: $RESPONSE"
            
            # Wait 2 seconds between requests
            sleep 2
          done
          
          echo "News generation complete!"
```

## .github/workflows/riot-news-cron.yml

```yaml
name: Riot News Scraper (Direct)

on:
  schedule:
    - cron: '0 15 * * 1,4'  # 9 AM CST (UTC-6) Monday, Thursday
  workflow_dispatch:

jobs:
  scrape-riot-news:
    runs-on: ubuntu-latest
    
    steps:
      - name: Start Riot News Scraping
        run: |
          echo "Starting Riot news scraping..."
          
          # 1. Get list of articles
          HTTP_CODE=$(curl -X GET https://endofseasontracker.com/api/news/scrape-riot/list \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            -o riot-articles.json \
            -w "%{http_code}")
          
          if [ $HTTP_CODE -ne 200 ]; then
            echo "Failed to get Riot articles list. HTTP code: $HTTP_CODE"
            cat riot-articles.json
            exit 1
          fi
          
          # Count articles
          ARTICLES_COUNT=$(jq '.articles | length' riot-articles.json)
          echo "Found $ARTICLES_COUNT Riot articles"
          
          if [ $ARTICLES_COUNT -eq 0 ]; then
            echo "No Riot articles found. Exiting."
            exit 0
          fi
          
          # 2. Process each article
          echo "Processing Riot articles..."
          for i in $(seq 0 $(($ARTICLES_COUNT - 1))); do
            echo "Processing Riot article $((i+1))/$ARTICLES_COUNT..."
            
            ARTICLE=$(jq ".articles[$i]" riot-articles.json)
            URL=$(echo $ARTICLE | jq -r '.url')
            TITLE=$(echo $ARTICLE | jq -r '.title')
            IMAGE=$(echo $ARTICLE | jq -r '.image')
            CATEGORY=$(echo $ARTICLE | jq -r '.category')
            
            # Create payload
            PAYLOAD=$(jq -n --arg url "$URL" --arg title "$TITLE" --arg image "$IMAGE" --arg category "$CATEGORY" \
              '{url: $url, title: $title, image: $image, category: $category}')
            
            RESULT=$(curl -X POST https://endofseasontracker.com/api/news/scrape-riot/process \
              -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
              -H "Content-Type: application/json" \
              -d "$PAYLOAD")
            
            echo "Result: $RESULT"
            
            # Wait 3 seconds between requests
            sleep 3
          done
          
          echo "Riot news scraping complete!"
```
