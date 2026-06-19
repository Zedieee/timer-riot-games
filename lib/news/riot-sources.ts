import * as cheerio from 'cheerio';
import axios from 'axios';
import { extractHeroImageFromHtml } from './image';
import { extractArticleFromNextData } from './next-data-extract';
import { getVideoOnlyReasonFromHtml } from './url-policy';
import { pickBestImageAttr, resolveAbsoluteImageUrl } from './image-url';
import { gameTagsFromUrl } from './source-utils';
import type { NewsCandidate, NewsCategory } from './types';

export interface RiotSourceArticle {
  title: string;
  url: string;
  description: string;
  image?: string;
  category?: NewsCategory;
  publishedAt?: string;
  gameTag?: string;
}

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function normalizeCategory(rawCategory: string | undefined): NewsCategory {
  if (!rawCategory) return 'riot';

  const lower = rawCategory.toLowerCase();
  if (lower.includes('patch') || lower.includes('balance')) return 'patches';
  if (lower.includes('esport') || lower.includes('competitive')) return 'esports';
  if (lower.includes('community') || lower.includes('creator')) return 'streamers';
  return 'riot';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseArticleDate($article: cheerio.Cheerio<any>): string | undefined {
  const cardDatetime = $article.find('[data-testid="card-date"] time').attr('datetime');
  if (cardDatetime) return cardDatetime;

  const datetime = $article.find('time').attr('datetime');
  if (datetime) return datetime;

  const metaDate = $article.find('meta[property="article:published_time"]').attr('content');
  if (metaDate) return metaDate;

  const dateText = $article
    .find('.date, [class*="date"], .published, [class*="publish"], [data-testid*="date"]')
    .first()
    .text()
    .trim();

  if (dateText) {
    const date = new Date(dateText);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  return undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractCardImage($link: cheerio.Cheerio<any>, baseUrl: string): string | undefined {
  const $img = $link.find('[data-testid="card-image"] img').first();
  const target = $img.length ? $img : $link.find('img').first();
  const raw = pickBestImageAttr({
    src: target.attr('src'),
    dataSrc: target.attr('data-src'),
    dataLazySrc: target.attr('data-lazy-src'),
    srcset: target.attr('srcset'),
  });

  return raw ? resolveAbsoluteImageUrl(raw, baseUrl) : undefined;
}

function extractRiotCards($: cheerio.CheerioAPI, baseUrl: string): RiotSourceArticle[] {
  const articles: RiotSourceArticle[] = [];

  $('a[data-testid="articlefeaturedcard-component"]').each((_, element) => {
    const $link = $(element);
    const url = $link.attr('href') || '';
    const title =
      $link.find('[data-testid="card-title"]').first().text().trim() ||
      $link.attr('aria-label') ||
      '';
    const description = $link.find('[data-testid="card-description"]').first().text().trim() || '';
    const image = extractCardImage($link, baseUrl);
    const category = $link.find('[data-testid="card-category"]').first().text().trim() || '';
    const publishedAt = parseArticleDate($link);

    if (title && url) {
      articles.push({
        title,
        url: url.startsWith('http') ? url : `${baseUrl}${url}`,
        description,
        image,
        category: normalizeCategory(category),
        publishedAt,
      });
    }
  });

  if (articles.length === 0) {
    $('a[href*="/news/"]').each((_, element) => {
      const $link = $(element);
      const url = $link.attr('href') || '';
      if (!url || url.endsWith('/news/')) return;

      const title =
        $link.find('h2, h3, h4').text().trim() ||
        $link.attr('title') ||
        $link.text().trim();
      const image = extractCardImage($link, baseUrl);

      if (title.length > 10) {
        articles.push({
          title,
          url: url.startsWith('http') ? url : `${baseUrl}${url}`,
          description: '',
          image,
          category: 'riot',
        });
      }
    });
  }

  const unique = articles.reduce<RiotSourceArticle[]>((acc, article) => {
    if (!acc.find((item) => item.url === article.url)) acc.push(article);
    return acc;
  }, []);

  return unique.sort((a, b) => {
    const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return dateB - dateA;
  });
}

async function fetchNewsPage(url: string, baseUrl: string): Promise<RiotSourceArticle[]> {
  const response = await axios.get(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    },
    timeout: 15000,
    maxRedirects: 5,
  });

  const $ = cheerio.load(response.data);
  return extractRiotCards($, baseUrl);
}

export async function scrapeLoLNews(limit = 5): Promise<RiotSourceArticle[]> {
  try {
    const articles = await fetchNewsPage(
      'https://www.leagueoflegends.com/en-us/news/',
      'https://www.leagueoflegends.com'
    );
    return articles.slice(0, limit).map((article) => ({ ...article, gameTag: 'lol' }));
  } catch (error) {
    console.error('Error scraping LoL news:', error);
    return [];
  }
}

export async function scrapeTftNews(limit = 5): Promise<RiotSourceArticle[]> {
  try {
    const articles = await fetchNewsPage(
      'https://teamfighttactics.leagueoflegends.com/en-us/news/',
      'https://teamfighttactics.leagueoflegends.com'
    );
    return articles.slice(0, limit).map((article) => ({ ...article, gameTag: 'tft' }));
  } catch (error) {
    console.error('Error scraping TFT news:', error);
    return [];
  }
}

export async function scrapeRiotGlobalNews(limit = 5): Promise<RiotSourceArticle[]> {
  try {
    const response = await axios.get('https://www.riotgames.com/en/news', {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);
    const articles: RiotSourceArticle[] = [];

    $('a[href*="/en/news/"]').each((_, element) => {
      const $link = $(element);
      const url = $link.attr('href') || '';
      const title = $link.find('h3, h2, span').first().text().trim() || $link.text().trim();
      const imageRaw = $link.find('img').first().attr('src') || '';
      const image = imageRaw ? resolveAbsoluteImageUrl(imageRaw, 'https://www.riotgames.com') : undefined;
      const text = `${title} ${$link.text()}`.toLowerCase();

      if (!title || title.length < 10) return;
      if (!text.includes('league') && !text.includes('tft') && !text.includes('valorant') && !text.includes('2xko')) return;

      articles.push({
        title,
        url: url.startsWith('http') ? url : `https://www.riotgames.com${url}`,
        description: '',
        image,
        category: text.includes('patch') ? 'patches' : 'riot',
        gameTag: text.includes('2xko')
          ? '2xko'
          : text.includes('valorant')
            ? 'valorant'
            : text.includes('tft')
              ? 'tft'
              : 'lol',
      });
    });

    const unique = articles.reduce<RiotSourceArticle[]>((acc, article) => {
      if (!acc.find((item) => item.url === article.url)) acc.push(article);
      return acc;
    }, []);

    return unique.slice(0, limit);
  } catch (error) {
    console.error('Error scraping Riot global news:', error);
    return [];
  }
}

export async function scrape2xkoNews(limit = 5): Promise<RiotSourceArticle[]> {
  try {
    const articles = await fetchNewsPage(
      'https://2xko.riotgames.com/en-us/news/',
      'https://2xko.riotgames.com'
    );
    return articles.slice(0, limit).map((article) => ({ ...article, gameTag: '2xko' }));
  } catch (error) {
    console.error('Error scraping 2XKO news:', error);
    return [];
  }
}

export async function scrapeRiotArticle(url: string): Promise<{
  title: string;
  content: string;
  image?: string;
  date?: string;
} | null> {
  try {
    const response = await axios.get(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
      timeout: 20000,
    });

    const html = response.data as string;

    const videoOnlyReason = getVideoOnlyReasonFromHtml(html);
    if (videoOnlyReason) {
      console.warn(`Skipping video-only Riot page: ${url}`);
      return null;
    }

    const nextData = extractArticleFromNextData(html);

    const pageHeroImage = extractHeroImageFromHtml(html, url);

    const $ = cheerio.load(html);

    const title =
      nextData?.title ||
      $('meta[property="og:title"]').attr('content') ||
      $('h1').first().text().trim() ||
      'Untitled';

    const ogImage = $('meta[property="og:image"]').attr('content');
    const twitterImage = $('meta[name="twitter:image"]').attr('content');
    const articleImg = pickBestImageAttr({
      src: $('article img').first().attr('src'),
      dataSrc: $('article img').first().attr('data-src'),
      srcset: $('article img').first().attr('srcset'),
    });

    const image =
      pageHeroImage ||
      resolveAbsoluteImageUrl(ogImage || '', url) ||
      resolveAbsoluteImageUrl(twitterImage || '', url) ||
      (articleImg ? resolveAbsoluteImageUrl(articleImg, url) : undefined);

    const date =
      nextData?.date ||
      $('meta[property="article:published_time"]').attr('content') ||
      $('time').attr('datetime');

    if (nextData?.content && nextData.content.length >= 200) {
      return {
        title,
        content: nextData.content,
        image,
        date,
      };
    }

    $('script, style, nav, header, footer').remove();

    let content = '';
    const selectors = ['article', '.article-content', 'main', '[data-testid="article-content"]'];

    for (const selector of selectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text().trim();
        if (content.length > 200) break;
      }
    }

    if (content.length < 200) {
      const paragraphs: string[] = [];
      $('p').each((_, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 40) paragraphs.push(text);
      });
      content = paragraphs.join('\n\n');
    }

    if (content.length < 200) return null;

    return {
      title,
      content: content.substring(0, 15000),
      image,
      date,
    };
  } catch (error) {
    console.error(`Error scraping Riot article ${url}:`, error);
    return null;
  }
}

export function toNewsCandidate(article: RiotSourceArticle): NewsCandidate {
  const gameTag = article.gameTag || gameTagsFromUrl(article.url)[0] || 'lol';
  return {
    title: article.title,
    summary: article.description || article.title,
    sourceUrl: article.url,
    sourceName: 'Riot Games',
    category: article.category || 'riot',
    imageUrl: article.image,
    publishedAt: article.publishedAt,
    gameTags: [gameTag],
  };
}

export async function discoverRiotCandidates(limitPerSource = 8): Promise<NewsCandidate[]> {
  const [lol, tft, xko] = await Promise.all([
    scrapeLoLNews(limitPerSource),
    scrapeTftNews(limitPerSource),
    scrape2xkoNews(limitPerSource),
  ]);

  // www.riotgames.com/en/news is mostly YouTube embeds — LoL/TFT/2XKO subdomains have text articles.
  return [...lol, ...tft, ...xko].map(toNewsCandidate);
}
