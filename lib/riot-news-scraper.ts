import * as cheerio from 'cheerio';
import axios from 'axios';

export interface RiotNewsArticle {
  title: string;
  url: string;
  description: string;
  image?: string;
  category?: string;
  date?: string;
}

/**
 * Normaliza categorías de Riot a las permitidas en la DB
 */
function normalizeCategory(rawCategory: string | undefined): 'riot' | 'esports' | 'streamers' | 'patches' | undefined {
  if (!rawCategory) return undefined;
  
  const lower = rawCategory.toLowerCase();
  
  // Mapeo de categorías de Riot a nuestras categorías
  if (lower.includes('game update') || lower.includes('announcement') || lower.includes('dev')) {
    return 'riot';
  }
  if (lower.includes('esport') || lower.includes('competitive')) {
    return 'esports';
  }
  if (lower.includes('patch') || lower.includes('balance')) {
    return 'patches';
  }
  if (lower.includes('community') || lower.includes('creator')) {
    return 'streamers';
  }
  
  // Por defecto, artículos de Riot
  return 'riot';
}

/**
 * Verifica si una fecha es del día actual
 */
function isToday(dateString: string): boolean {
  if (!dateString) return false;
  
  try {
    const articleDate = new Date(dateString);
    const today = new Date();
    
    return (
      articleDate.getFullYear() === today.getFullYear() &&
      articleDate.getMonth() === today.getMonth() &&
      articleDate.getDate() === today.getDate()
    );
  } catch {
    return false;
  }
}

/**
 * Intenta extraer fecha de diferentes formatos
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseArticleDate($article: any): string | undefined {
  // Riot Games usa <time datetime> en [data-testid="card-date"]
  const cardDatetime = $article.find('[data-testid="card-date"] time').attr('datetime');
  if (cardDatetime) return cardDatetime;
  
  // Formato ISO en <time datetime> (genérico)
  const datetime = $article.find('time').attr('datetime');
  if (datetime) return datetime;
  
  // Meta tags
  const metaDate = $article.find('meta[property="article:published_time"]').attr('content');
  if (metaDate) return metaDate;
  
  // Texto de fecha (intentar parsear)
  const dateText = $article.find('.date, [class*="date"], .published, [class*="publish"], [data-testid*="date"]').first().text().trim();
  if (dateText) {
    // Buscar patrones comunes: "Dec 3, 2025", "3/12/2025", "2025-12-03"
    try {
      const date = new Date(dateText);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    } catch {
      // Ignorar si no se puede parsear
    }
  }
  
  return undefined;
}

/**
 * Scrapea la página oficial de noticias de League of Legends
 * https://www.leagueoflegends.com/en-us/news/
 */
export async function scrapeRiotNewsPage(): Promise<RiotNewsArticle[]> {
  try {
    console.log('🔍 Scraping Riot Games news page...');
    
    const response = await axios.get('https://www.leagueoflegends.com/en-us/news/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      timeout: 15000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(response.data);
    const articles: RiotNewsArticle[] = [];

    // Riot Games usa diferentes estructuras dependiendo de cómo cargue el contenido
    // Vamos a intentar múltiples selectores para capturar los artículos
    
    // Selector 1: Links con data-testid="articlefeaturedcard-component" (estructura principal de Riot)
    $('a[data-testid="articlefeaturedcard-component"]').each((_, element) => {
      const $link = $(element);
      
      const url = $link.attr('href') || '';
      const ariaLabel = $link.attr('aria-label') || '';
      
      const title = $link.find('[data-testid="card-title"]').first().text().trim() || ariaLabel;
      
      const description = $link.find('[data-testid="card-description"]').first().text().trim() || '';
      
      const image = $link.find('[data-testid="card-image"] img').first().attr('src') || 
                    $link.find('img').first().attr('src') || '';
      
      const category = $link.find('[data-testid="card-category"]').first().text().trim() || '';
      
      const date = parseArticleDate($link);

      if (title && url) {
        articles.push({
          title,
          url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
          description,
          image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
          category: normalizeCategory(category),
          date,
        });
      }
    });

    // Selector 2: Artículos genéricos (fallback)
    if (articles.length === 0) {
      $('article').each((_, element) => {
        const $article = $(element);
        
        const title = $article.find('h2, h3, h4, .article-title, [class*="title"]').first().text().trim() ||
                      $article.find('a').first().attr('title') || '';
        
        const url = $article.find('a').first().attr('href') || '';
        
        const description = $article.find('p, .description, [class*="description"], [class*="excerpt"]').first().text().trim() || '';
        
        const image = $article.find('img').first().attr('src') || 
                      $article.find('img').first().attr('data-src') ||
                      $article.find('[style*="background-image"]').first().css('background-image')?.match(/url\(['"]?([^'"]+)['"]?\)/)?.[1] || '';
        
        const category = $article.find('.category, [class*="category"], [class*="tag"]').first().text().trim() || '';
        
        const date = parseArticleDate($article);

        if (title && url) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description,
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
            category: normalizeCategory(category),
            date,
          });
        }
      });
    }

    // Selector 3: Cards o grid items (fallback adicional)
    if (articles.length === 0) {
      $('[data-testid="card"], .card, .news-card, [class*="card"], [class*="item"]').each((_, element) => {
        const $card = $(element);
        
        // Buscar el link padre si existe
        const $link = $card.closest('a').length > 0 ? $card.closest('a') : $card.find('a').first();
        
        const title = $card.find('[data-testid="card-title"]').first().text().trim() ||
                      $card.find('h2, h3, h4, .title, [class*="title"]').first().text().trim() ||
                      $link.attr('aria-label') ||
                      $link.attr('title') || '';
        
        const url = $link.attr('href') || '';
        
        const description = $card.find('[data-testid="card-description"]').first().text().trim() ||
                           $card.find('p, .description, [class*="description"]').first().text().trim() || '';
        
        const image = $card.find('[data-testid="card-image"] img').first().attr('src') ||
                      $card.find('img').first().attr('src') || 
                      $card.find('img').first().attr('data-src') || '';
        
        const category = $card.find('[data-testid="card-category"]').first().text().trim() ||
                        $card.find('.category, [class*="category"]').first().text().trim() || '';
        
        const date = parseArticleDate($card);

        if (title && url) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description,
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
            category: normalizeCategory(category),
            date,
          });
        }
      });
    }

    // Selector 4: Links con imágenes (último fallback)
    if (articles.length === 0) {
      $('a[href*="/news/"]').each((_, element) => {
        const $link = $(element);
        const url = $link.attr('href') || '';
        
        if (!url || url === '/en-us/news/' || url === '/news/') return;
        
        const title = $link.find('h2, h3, h4').text().trim() ||
                      $link.attr('title') ||
                      $link.text().trim();
        
        const image = $link.find('img').first().attr('src') || 
                      $link.find('img').first().attr('data-src') || '';
        
        if (title && title.length > 10) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description: '',
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
          });
        }
      });
    }

    // Eliminar duplicados basados en URL
    const uniqueArticles = articles.reduce((acc, article) => {
      if (!acc.find(a => a.url === article.url)) {
        acc.push(article);
      }
      return acc;
    }, [] as RiotNewsArticle[]);

    console.log(`📰 Found ${uniqueArticles.length} total articles`);
    
    // Filtrar solo noticias del día actual
    const todayArticles = uniqueArticles.filter(article => {
      if (!article.date) {
        console.log(`   ⚠️ Skipping "${article.title.substring(0, 50)}..." (no date found)`);
        return false;
      }
      
      const today = isToday(article.date);
      if (!today) {
        console.log(`   ⏭️ Skipping "${article.title.substring(0, 50)}..." (date: ${article.date.substring(0, 10)})`);
      } else {
        console.log(`   ✅ Today's article: "${article.title.substring(0, 50)}..."`);
      }
      
      return today;
    });
    
    console.log(`✅ Filtered to ${todayArticles.length} articles from TODAY (${new Date().toISOString().split('T')[0]})`);
    
    return todayArticles;
  } catch (error) {
    console.error('❌ Error scraping Riot news page:', error);
    return [];
  }
}

/**
 * Scrapea el contenido completo de un artículo individual de Riot
 */
export async function scrapeRiotArticle(url: string): Promise<{
  title: string;
  content: string;
  image?: string;
  author?: string;
  date?: string;
} | null> {
  try {
    console.log(`      🔍 Fetching URL: ${url}`);
    
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      timeout: 5000, // Reducido a 5 segundos
      maxRedirects: 2,
    });

    console.log(`      ✓ HTTP ${response.status}`);

    const $ = cheerio.load(response.data);

    // Remover elementos no deseados
    $('script, style, nav, header, footer, iframe, .advertisement, .ad, .social-share').remove();

    // Extraer título
    const title = $('h1').first().text().trim() ||
                  $('meta[property="og:title"]').attr('content') ||
                  $('title').text().trim();

    // Extraer imagen principal
    const image = $('meta[property="og:image"]').attr('content') ||
                  $('.article-image img, .featured-image img').first().attr('src') ||
                  $('article img').first().attr('src');

    // Extraer autor
    const author = $('.author-name, .by-author, [class*="author"]').text().trim() ||
                   $('meta[name="author"]').attr('content') ||
                   'Riot Games';

    // Extraer fecha
    const date = $('time').attr('datetime') ||
                 $('.publish-date, [class*="date"]').first().text().trim() ||
                 $('meta[property="article:published_time"]').attr('content');

    // Extraer contenido
    let content = '';
    const contentSelectors = [
      'article .content',
      'article .article-content',
      '.article-body',
      'article',
      'main article',
      '.post-content',
    ];

    for (const selector of contentSelectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text().trim();
        if (content.length > 300) break;
      }
    }

    // Si no encontramos suficiente contenido, extraer todos los párrafos
    if (!content || content.length < 300) {
      const paragraphs: string[] = [];
      $('p').each((_, elem) => {
        const text = $(elem).text().trim();
        if (text.length > 50) {
          paragraphs.push(text);
        }
      });
      content = paragraphs.join('\n\n');
    }

    if (!content || content.length < 200) {
      console.log(`      ⚠️ Insufficient content: ${content?.length || 0} characters (need 200+)`);
      return null;
    }

    // Limpiar el contenido - aumentar a 5000 chars para mejor calidad
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim()
      .substring(0, 5000); // Más contenido = mejor blog

    console.log(`      ✓ Extracted: ${content.length} chars, ${content.split(' ').length} words`);

    return {
      title,
      content,
      image: image?.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
      author,
      date,
    };
  } catch (error) {
    console.error(`      ❌ Scraping error:`, error instanceof Error ? error.message : error);
    return null;
  }
}
