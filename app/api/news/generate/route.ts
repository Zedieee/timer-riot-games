import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const runtime = 'edge';
export const maxDuration = 60;

interface GeneratedArticle {
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  source: string;
}

async function generateNewsWithAI(topic: string): Promise<GeneratedArticle[]> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  
  if (!apiKey) {
    throw new Error('DeepSeek API key not configured');
  }

  const prompt = `Generate 3-5 recent League of Legends news articles about: ${topic}

IMPORTANT: Generate realistic, current news (November 2025) about:
- Riot Games updates and announcements
- Esports tournaments (Worlds, LCS, LEC, LCK, LPL)
- Popular streamers and content creators
- Game patches and champion updates
- Professional player moves and team changes

Return ONLY a valid JSON array with this exact structure:
[
  {
    "title": "Article Title",
    "summary": "Brief 1-2 sentence summary",
    "content": "Full article content (200-300 words with multiple paragraphs separated by \\n\\n)",
    "category": "riot|esports|streamers|patches",
    "source": "Official source name"
  }
]

Make it engaging and realistic. Focus on content that would interest LoL players.`;

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are a League of Legends news writer. Generate realistic, engaging news articles in JSON format only. Be current and factual.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '[]';
    
    // Limpiar y parsear el JSON
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const articles = JSON.parse(cleanContent);

    return articles;
  } catch (error) {
    console.error('AI generation error:', error);
    return [];
  }
}

export async function POST(request: Request) {
  try {
    // Verificar cron secret para seguridad
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log('🗞️ Generating news articles...');

    // Generar noticias para diferentes categorías
    const topics = [
      'Riot Games announcements and game updates',
      'League of Legends esports tournaments and matches',
      'Popular LoL streamers and content creators',
      'New patches and champion updates'
    ];

    const allNewsPromises = topics.map(topic => generateNewsWithAI(topic));
    const newsResults = await Promise.all(allNewsPromises);
    const newArticles = newsResults.flat();

    if (newArticles.length === 0) {
      throw new Error('No articles generated');
    }

    // Insertar en Supabase
    const articlesToInsert = newArticles.map(article => ({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: article.title,
      summary: article.summary,
      content: article.content,
      category: article.category,
      source: article.source,
      date: new Date().toISOString(),
    }));

    const { data, error } = await supabase
      .from('news')
      .insert(articlesToInsert)
      .select();

    if (error) throw error;

    console.log(`✅ Generated ${newArticles.length} new articles`);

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
