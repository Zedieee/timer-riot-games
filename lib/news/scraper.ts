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
    const response = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      timeout: 12000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(response.data);
    $('script, style, nav, header, footer, iframe, .advertisement, .ad').remove();

    const image =
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      $('article img').first().attr('src') ||
      $('.post-thumbnail img').attr('src') ||
      $('.featured-image img').attr('src');

    const title =
      $('meta[property="og:title"]').attr('content') ||
      $('h1').first().text().trim() ||
      $('title').text().trim();

    const author =
      $('meta[name="author"]').attr('content') ||
      $('.author-name').text().trim() ||
      $('[rel="author"]').text().trim();

    const date =
      $('meta[property="article:published_time"]').attr('content') ||
      $('time').attr('datetime') ||
      $('.publish-date').text().trim();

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

    if (!content || content.length < 200) {
      const texts: string[] = [];
      $('p').each((_, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 50) texts.push(text);
      });
      content = texts.join('\n\n');
    }

    if (!content || content.length < 100) {
      return null;
    }

    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim()
      .substring(0, 5000);

    return {
      title: title || 'Untitled',
      content,
      image: image || undefined,
      author,
      date,
    };
  } catch (error) {
    console.error(`Error scraping ${url}:`, error);
    return null;
  }
}
