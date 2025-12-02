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
            content: 'You are a professional esports and gaming journalist. Transform scraped content into engaging blog posts.'
          },
          {
            role: 'user',
            content: `Based on this scraped article content, create an engaging blog post:

SCRAPED CONTENT:
${scrapedContent.substring(0, 3000)}

ORIGINAL TITLE: ${originalTitle}
CATEGORY: ${category}

Create:
1. An engaging title (if original is generic)
2. A 2-3 sentence summary
3. A well-structured blog post (400-600 words) with:
   - Clear introduction
   - Main points organized in paragraphs
   - Engaging conclusion
   - Professional tone but accessible

Return ONLY valid JSON:
{
  "title": "Engaging title here",
  "summary": "Brief summary here",
  "content": "Full blog post with \\n\\n between paragraphs"
}`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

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
