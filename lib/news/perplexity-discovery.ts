import type { NewsCandidate, NewsCategory } from './types';
import { isSupportedNewsUrl } from './url-policy';

const CATEGORY_QUERIES: Record<NewsCategory, string> = {
  riot: 'League of Legends official Riot Games announcements and game updates',
  esports: 'League of Legends esports LEC LCS LCK Worlds MSI competitive news',
  streamers: 'League of Legends streamers creators community news',
  patches: 'League of Legends patch notes balance changes PBE updates',
};

interface PerplexityArticle {
  title: string;
  summary: string;
  content?: string;
  category: NewsCategory;
  source: string;
  sourceUrl: string;
}

function parseJsonArray(content: string): PerplexityArticle[] {
  const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed = JSON.parse(cleanContent);
  return Array.isArray(parsed) ? parsed : [];
}

export async function discoverPerplexityArticles(
  category: NewsCategory,
  limit = 1
): Promise<NewsCandidate[]> {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  if (!apiKey) {
    console.warn('PERPLEXITY_API_KEY not configured');
    return [];
  }

  const query = CATEGORY_QUERIES[category];
  const now = new Date();
  const threeDaysAgo = new Date(now);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content:
              'You are a League of Legends news aggregator. Return only real, recent articles with verifiable URLs. Never invent links.',
          },
          {
            role: 'user',
            content: `Find up to ${limit} real League of Legends news articles about: ${query}

Rules:
- Only articles published in the last 72 hours (since ${threeDaysAgo.toISOString().split('T')[0]})
- Each item must include the ACTUAL source URL
- Return ONLY valid JSON array, no markdown

[
  {
    "title": "Exact article title",
    "summary": "120-200 char summary",
    "category": "${category}",
    "source": "Source name",
    "sourceUrl": "https://actual-url.com/article"
  }
]

If nothing found, return [].`,
          },
        ],
        temperature: 0.2,
        max_tokens: 1200,
      }),
    });

    if (!response.ok) {
      console.error(`Perplexity API error: ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '[]';
    const articles = parseJsonArray(content);

    return articles
      .filter((article) => article.title && article.sourceUrl?.startsWith('http'))
      .filter((article) => isSupportedNewsUrl(article.sourceUrl))
      .map((article) => ({
        title: article.title,
        summary: article.summary || article.title,
        sourceUrl: article.sourceUrl,
        sourceName: article.source || 'Unknown',
        category,
        gameTags: ['lol'],
      }));
  } catch (error) {
    console.error(`Perplexity discovery error (${category}):`, error);
    return [];
  }
}

export async function discoverAllPerplexityArticles(): Promise<NewsCandidate[]> {
  const categories: NewsCategory[] = ['riot', 'esports', 'streamers', 'patches'];
  const results = await Promise.all(categories.map((category) => discoverPerplexityArticles(category, 1)));
  return results.flat();
}
