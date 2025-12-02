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
            content: `You are an experienced League of Legends blogger and content creator who writes engaging, informative articles for a gaming audience. 

Your writing style:
- Professional yet conversational and accessible
- Enthusiastic about League of Legends and esports
- Detail-oriented, providing context and analysis
- Use gaming terminology naturally
- Structure content with clear sections
- Include relevant details from the source material
- Write in a way that both casual players and hardcore fans can enjoy

Your goal is to transform official announcements and news into compelling blog posts that inform and engage readers.`
          },
          {
            role: 'user',
            content: `I need you to write a high-quality blog post based on this League of Legends article I scraped from the official Riot Games website.

ORIGINAL ARTICLE CONTENT:
${scrapedContent.substring(0, 4000)}

METADATA:
- Original Title: ${originalTitle}
- Category: ${category}

INSTRUCTIONS:
As a professional League of Legends blogger, create an engaging blog post that:
1. Has a catchy, SEO-friendly title (different from original if it's too generic)
2. Opens with a compelling 2-3 sentence summary that hooks readers
3. Expands the content into 500-700 words with:
   - An engaging introduction that sets context
   - Main body with 3-4 well-developed paragraphs
   - Include all important details, stats, dates, and information from the source
   - Use subheadings or natural section breaks
   - Explain WHY this matters to players
   - Add context about how it affects gameplay or the community
   - End with a strong conclusion or forward-looking statement
4. Maintain an enthusiastic but professional tone
5. Use natural gaming language and terminology
6. Make it feel like a real blog post, not a press release

Return ONLY valid JSON in this format:
{
  "title": "Your engaging blog title here",
  "summary": "A compelling 2-3 sentence summary that makes readers want to read more",
  "content": "Your full blog post here with \\n\\n between paragraphs. Include all relevant details from the source material. Make it informative and engaging."
}

Important: The content should be substantial and well-written, using ALL the information provided in the scraped content.`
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
