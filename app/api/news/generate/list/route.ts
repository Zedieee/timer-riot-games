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
