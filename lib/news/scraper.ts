import * as cheerio from 'cheerio';
import axios from 'axios';
import { extractHeroImageFromHtml } from './image';
import { extractArticleFromNextData } from './next-data-extract';
import { pickBestImageAttr, resolveAbsoluteImageUrl } from './image-url';
import { isRiotNewsUrl } from './source-utils';
import { getUnsupportedNewsReason, getVideoOnlyReasonFromHtml } from './url-policy';

export class UnsupportedNewsUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedNewsUrlError';
  }
}

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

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

    const html = response.data as string;
    const nextData = extractArticleFromNextData(html);

    const pageHeroImage = extractHeroImageFromHtml(html, url);
    const $ = cheerio.load(html);
    $('script, style, nav, header, footer, iframe, .advertisement, .ad').remove();

    const title =
      nextData?.title ||
      $('meta[property="og:title"]').attr('content') ||
      $('h1').first().text().trim() ||
      $('title').text().trim();

    const imageRaw =
      pageHeroImage ||
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      pickBestImageAttr({
        src: $('article img').first().attr('src'),
        dataSrc: $('article img').first().attr('data-src'),
        srcset: $('article img').first().attr('srcset'),
      }) ||
      $('.post-thumbnail img').attr('src') ||
      $('.featured-image img').attr('src');

    const image = imageRaw ? resolveAbsoluteImageUrl(imageRaw, url) : undefined;

    const author =
      $('meta[name="author"]').attr('content') ||
      $('.author-name').text().trim() ||
      $('[rel="author"]').text().trim();

    const date =
      nextData?.date ||
      $('meta[property="article:published_time"]').attr('content') ||
      $('time').attr('datetime') ||
      $('.publish-date').text().trim();

    if (nextData?.content && nextData.content.length >= 200) {
      return {
        title: title || 'Untitled',
        content: nextData.content,
        image: image || undefined,
        author,
        date,
      };
    }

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
      .substring(0, 15000);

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

export async function scrapeArticleContent(url: string): Promise<ScrapedContent | null> {
  const blocked = getUnsupportedNewsReason(url);
  if (blocked) {
    throw new UnsupportedNewsUrlError(blocked);
  }

  if (isRiotNewsUrl(url)) {
    const { scrapeRiotArticle } = await import('./riot-sources');
    const result = await scrapeRiotArticle(url);
    if (result && result.content.length >= 200) {
      return result;
    }

    try {
      const response = await axios.get(url, {
        headers: { 'User-Agent': USER_AGENT },
        timeout: 15000,
      });
      const videoReason = getVideoOnlyReasonFromHtml(response.data as string);
      if (videoReason) {
        throw new UnsupportedNewsUrlError(videoReason);
      }
    } catch (error) {
      if (error instanceof UnsupportedNewsUrlError) throw error;
    }

    return result;
  }

  return scrapeArticle(url);
}
