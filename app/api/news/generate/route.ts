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
}export async function POST(request: Request) {
  try {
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

    // Buscar noticias reales por categoría
    const categories = [
      { query: 'Riot Games official announcements and updates', category: 'riot' },
      { query: 'League of Legends esports tournaments matches LCS LEC Worlds', category: 'esports' },
      { query: 'League of Legends streamers content creators', category: 'streamers' },
      { query: 'League of Legends patch notes champion updates', category: 'patches' },
    ];

    const newsPromises = categories.map(({ query, category }) => 
      searchRealNews(query, category)
    );
    
    const newsResults = await Promise.all(newsPromises);
    let newArticles = newsResults.flat().filter(article => article && article.title);

    console.log(`📰 Found ${newArticles.length} articles, starting scraping...`);

    // Scraping y mejora con IA
    const enhancedArticles = await Promise.all(
      newArticles.map(async (article) => {
        try {
          // Scrape el contenido real del artículo
          const scraped = await scrapeArticle(article.sourceUrl);
          
          if (!scraped || scraped.content.length < 100) {
            console.log(`⚠️ Skipping ${article.title} - insufficient content`);
            return null;
          }

          // Mejorar con IA usando el contenido scrapeado
          const enhanced = await enhanceArticleWithAI(
            scraped.content,
            article.title,
            article.category
          );

          return {
            ...article,
            title: enhanced.title,
            summary: enhanced.summary,
            content: enhanced.content,
            image_url: scraped.image,
            scraped_content: scraped.content.substring(0, 2000),
          };
        } catch (error) {
          console.error(`Error processing ${article.title}:`, error);
          return null;
        }
      })
    );

    newArticles = enhancedArticles.filter(a => a !== null) as typeof newArticles;
    console.log(`✅ Successfully processed ${newArticles.length} articles`);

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

    // Insertar en Supabase con ID único basado en timestamp
    const timestamp = Date.now();
    const articlesToInsert = newArticles.map((article, index) => {
      const uniqueId = `${timestamp}-${index}`;
      return {
        id: uniqueId,
        title: article.title,
        summary: article.summary,
        content: article.content,
        category: article.category,
        source: article.source,
        source_url: article.sourceUrl,
        slug: generateSlug(article.title, uniqueId),
        image_url: article.image_url || null,
        scraped_content: article.scraped_content || null,
        date: new Date().toISOString(),
      };
    });

    const { data, error } = await supabase
      .from('news')
      .insert(articlesToInsert)
      .select();

    if (error) throw error;

    console.log(`✅ Generated and inserted ${newArticles.length} new articles`);

    return NextResponse.json({
      success: true,
      generated: newArticles.length,
      articles: data?.map(a => ({ id: a.id, title: a.title, category: a.category })),
    });
  } catch (error) {
    console.error('Error generating news:', error);
    return NextResponse.json(
      { error: 'Failed to generate news', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
