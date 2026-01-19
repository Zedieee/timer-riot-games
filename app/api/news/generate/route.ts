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
