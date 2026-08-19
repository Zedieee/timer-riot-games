import type { PortableTextBlockInput } from './types';
import type { NewsCategory } from './types';

export interface RewriteResult {
  title: string;
  excerpt: string;
  blocks: PortableTextBlockInput[];
}

function randomKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function span(text: string, marks: string[] = []): PortableTextBlockInput['children'][number] {
  return { _type: 'span', _key: randomKey(), text, marks };
}

function block(
  style: PortableTextBlockInput['style'],
  text: string,
  listItem?: PortableTextBlockInput['listItem']
): PortableTextBlockInput {
  return {
    _type: 'block',
    _key: randomKey(),
    style,
    ...(listItem ? { listItem, level: 1 } : {}),
    children: [span(text)],
    markDefs: [],
  };
}

const VALID_BLOCK_STYLES: PortableTextBlockInput['style'][] = ['normal', 'h2', 'h3', 'blockquote'];

function parseAiBlocks(rawBlocks: Array<{ style?: string; text?: string; listItem?: string }>): PortableTextBlockInput[] {
  return rawBlocks
    .filter((item) => item.text?.trim())
    .map((item) => {
      let style = (item.style || 'normal') as PortableTextBlockInput['style'];
      let listItem = item.listItem as PortableTextBlockInput['listItem'] | undefined;

      // The AI sometimes emits style:"bullet" or style:"number" instead of the
      // correct Sanity structure (style:"normal" + listItem:"bullet"). Normalise
      // those so @portabletext/react never sees an unknown block style.
      if (style === ('bullet' as string) || style === ('number' as string)) {
        listItem = style as PortableTextBlockInput['listItem'];
        style = 'normal';
      } else if (!VALID_BLOCK_STYLES.includes(style)) {
        style = 'normal';
      }

      return block(style, item.text!.trim(), listItem);
    });
}

function fallbackBlocks(scrapedContent: string, sourceUrl: string, sourceName: string): PortableTextBlockInput[] {
  const paragraphs = scrapedContent
    .split(/\n\n+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 40);

  const blocks: PortableTextBlockInput[] = [];

  if (paragraphs[0]) {
    blocks.push(block('normal', paragraphs[0]));
  }

  for (let i = 1; i < Math.min(paragraphs.length, 8); i += 1) {
    if (i % 2 === 1) {
      blocks.push(block('h2', `Key update ${Math.ceil(i / 2)}`));
    }
    blocks.push(block('normal', paragraphs[i]));
  }

  if (paragraphs.length < 3) {
    const extra = scrapedContent.replace(/\s+/g, ' ').trim();
    blocks.push(block('h2', 'What players should know'));
    blocks.push(block('normal', extra.slice(0, 900)));
    if (extra.length > 900) {
      blocks.push(block('normal', extra.slice(900, 1800)));
    }
  }

  blocks.push(
    block('blockquote', `Read the full story at ${sourceName}.`),
    block('normal', `Source: ${sourceUrl}`)
  );

  return blocks;
}

export async function rewriteArticleToPortableText(
  scrapedContent: string,
  originalTitle: string,
  category: NewsCategory,
  sourceName: string,
  sourceUrl: string
): Promise<RewriteResult> {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    const blocks = fallbackBlocks(scrapedContent, sourceUrl, sourceName);
    return {
      title: originalTitle,
      excerpt: scrapedContent.substring(0, 220).trim(),
      blocks,
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content:
              'You are an experienced Riot Games news blogger covering League of Legends, Teamfight Tactics, Valorant, 2XKO, and esports. Rewrite source material into original, well-structured blog content. Return valid JSON only.',
          },
          {
            role: 'user',
            content: `Rewrite this Riot Games news item into a blog article.

SOURCE:
${scrapedContent.substring(0, 9000)}

METADATA:
- Original title: ${originalTitle}
- Category: ${category}
- Source: ${sourceName}
- Source URL: ${sourceUrl}

Requirements:
- SEO title (20-120 chars)
- Excerpt (120-280 chars)
- ~600+ words equivalent across blocks
- Lead paragraph, 3-5 h2 sections, bullet list where useful
- End with source attribution referencing ${sourceName}
- Original wording (not copied verbatim)

Return ONLY JSON:
{
  "title": "...",
  "excerpt": "...",
  "blocks": [
    { "style": "normal", "text": "Lead paragraph..." },
    { "style": "h2", "text": "Section title" },
    { "style": "normal", "text": "Section content..." },
    { "style": "bullet", "text": "List item", "listItem": "bullet" },
    { "style": "blockquote", "text": "Source attribution with link context" }
  ]
}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 2800,
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '{}';
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const result = JSON.parse(cleanContent);

    const blocks = parseAiBlocks(result.blocks || []);
    if (blocks.length < 3) {
      throw new Error('Insufficient AI blocks');
    }

    return {
      title: result.title || originalTitle,
      excerpt: result.excerpt || scrapedContent.substring(0, 220).trim(),
      blocks,
    };
  } catch (error) {
    console.error('AI rewrite error:', error);
    const blocks = fallbackBlocks(scrapedContent, sourceUrl, sourceName);
    return {
      title: originalTitle,
      excerpt: scrapedContent.substring(0, 220).trim(),
      blocks,
    };
  }
}

export function blocksToPlainText(blocks: PortableTextBlockInput[]): string {
  return blocks.map((item) => item.children.map((child) => child.text).join('')).join('\n');
}

export function countHeadings(blocks: PortableTextBlockInput[]): number {
  return blocks.filter((block) => block.style === 'h2' || block.style === 'h3').length;
}
