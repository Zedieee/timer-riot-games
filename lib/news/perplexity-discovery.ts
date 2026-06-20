import type { NewsCandidate, NewsCategory } from './types';

interface PerplexityTopic {
  category: NewsCategory;
  gameTags: string[];
  prompt: string;
}

const PERPLEXITY_TOPICS: PerplexityTopic[] = [
  {
    category: 'riot',
    gameTags: ['lol'],
    prompt:
      'the most interesting recent news, announcements, leaks or reveals about Riot Games and its titles (League of Legends, Teamfight Tactics, Valorant, 2XKO, Wild Rift, Arcane)',
  },
  {
    category: 'esports',
    gameTags: ['lol'],
    prompt:
      'the most interesting recent League of Legends / Valorant esports news: LEC, LCS, LCK, LPL, Worlds, MSI, VCT, roster moves, results, drama, storylines',
  },
  {
    category: 'streamers',
    gameTags: ['lol'],
    prompt:
      'the most interesting recent news about League of Legends and Riot Games streamers and content creators, including notable tweets, controversies, returns, milestones, or viral moments',
  },
  {
    category: 'patches',
    gameTags: ['lol'],
    prompt:
      'the most interesting recent League of Legends or Teamfight Tactics patch, balance, PBE, or gameplay-update news',
  },
];

interface PerplexityItem {
  title?: string;
  summary?: string;
  content?: string;
  source?: string;
  sourceUrl?: string;
  imageUrl?: string;
}

function parseJsonArray(content: string): PerplexityItem[] {
  const clean = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

  try {
    const parsed = JSON.parse(clean);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.articles)) return parsed.articles;
    return [];
  } catch {
    // Try to salvage a JSON array embedded in prose
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return [];
      }
    }
    return [];
  }
}

export async function discoverPerplexityTopic(
  topic: PerplexityTopic,
  limit = 2
): Promise<NewsCandidate[]> {
  const apiKey = process.env.PERPLEXITY_API_KEY;
  if (!apiKey) {
    console.warn('PERPLEXITY_API_KEY not configured');
    return [];
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sinceDate = sevenDaysAgo.toISOString().split('T')[0];

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content:
              'You are a Riot Games community news researcher. You find real, recent, interesting stories and write a short original summary of each. Always include a real, verifiable source URL (official site, reputable outlet, or the actual tweet/X post). Never invent URLs. Return valid JSON only.',
          },
          {
            role: 'user',
            content: `Find up to ${limit} genuinely interesting items about: ${topic.prompt}

Rules:
- Only things from the last 7 days (since ${sinceDate}).
- Tweets / X posts are allowed if they are notable and you include the real post URL.
- For each item, write an ORIGINAL "content" of 3-5 short paragraphs (roughly 120-250 words) explaining what happened and why it matters. Do not copy text verbatim.
- "sourceUrl" must be the REAL link to the source (article, official post, or tweet).
- "imageUrl" (optional): a REAL, direct, hotlinkable image URL related to the story (official splash art, key image, or the post's image). Use "" if you are not sure it is real — never invent one.
- Return ONLY a valid JSON array, no markdown, no commentary.

[
  {
    "title": "Clear, specific headline (max 110 chars)",
    "summary": "120-200 char teaser",
    "content": "3-5 short original paragraphs separated by blank lines.",
    "source": "Source name (outlet, Riot, or @handle)",
    "sourceUrl": "https://real-url",
    "imageUrl": "https://real-image-or-empty"
  }
]

If nothing genuinely newsworthy is found, return [].`,
          },
        ],
        temperature: 0.3,
        max_tokens: 2200,
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`Perplexity API error (${topic.category}): ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '[]';
    const items = parseJsonArray(content);

    return items
      .filter((item) => item.title && item.sourceUrl?.startsWith('http'))
      .map((item) => {
        const prewritten = (item.content || item.summary || '').trim();
        const imageUrl = item.imageUrl?.trim();
        return {
          title: item.title!.trim(),
          summary: (item.summary || item.title || '').trim(),
          sourceUrl: item.sourceUrl!,
          sourceName: item.source?.trim() || 'Perplexity',
          category: topic.category,
          gameTags: topic.gameTags,
          sourceType: 'perplexity' as const,
          imageUrl: imageUrl && imageUrl.startsWith('http') ? imageUrl : undefined,
          prewrittenContent: prewritten.length >= 80 ? prewritten : undefined,
        };
      })
      .filter((candidate) => candidate.prewrittenContent);
  } catch (error) {
    console.error(`Perplexity discovery error (${topic.category}):`, error);
    return [];
  }
}

export async function discoverAllPerplexityArticles(): Promise<NewsCandidate[]> {
  const results = await Promise.all(
    PERPLEXITY_TOPICS.map((topic) => discoverPerplexityTopic(topic, 2))
  );
  return results.flat();
}
