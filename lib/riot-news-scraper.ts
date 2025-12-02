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
    
    // Selector 1: Artículos principales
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
      
      const date = $article.find('time').attr('datetime') ||
                   $article.find('.date, [class*="date"]').first().text().trim() || '';

      if (title && url) {
        articles.push({
          title,
          url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
          description,
          image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
          category,
          date,
        });
      }
    });

    // Selector 2: Cards o grid items
    if (articles.length === 0) {
      $('.card, .news-card, [class*="card"], [class*="item"]').each((_, element) => {
        const $card = $(element);
        
        const title = $card.find('h2, h3, h4, .title, [class*="title"]').first().text().trim() ||
                      $card.find('a').first().attr('title') || '';
        
        const url = $card.find('a').first().attr('href') || '';
        
        const description = $card.find('p, .description, [class*="description"]').first().text().trim() || '';
        
        const image = $card.find('img').first().attr('src') || 
                      $card.find('img').first().attr('data-src') || '';
        
        const category = $card.find('.category, [class*="category"]').first().text().trim() || '';
        
        const date = $card.find('time').attr('datetime') ||
                     $card.find('.date, [class*="date"]').first().text().trim() || '';

        if (title && url) {
          articles.push({
            title,
            url: url.startsWith('http') ? url : `https://www.leagueoflegends.com${url}`,
            description,
            image: image.startsWith('http') ? image : image ? `https://www.leagueoflegends.com${image}` : undefined,
            category,
            date,
          });
        }
      });
    }

    // Selector 3: Links con imágenes (fallback)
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

    console.log(`✅ Found ${uniqueArticles.length} articles from Riot News`);
    
    return uniqueArticles.slice(0, 10); // Limitar a 10 artículos más recientes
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
      timeout: 10000,
      maxRedirects: 3,
    });

    console.log(`      ✓ HTTP ${response.status} - Content length: ${response.data?.length || 0} bytes`);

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

    // Limpiar el contenido
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim()
      .substring(0, 6000);

    console.log(`      ✓ Extracted: ${content.length} chars, Title: "${title.substring(0, 50)}..."`);
    if (image) console.log(`      ✓ Image found: ${image.substring(0, 60)}...`);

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
