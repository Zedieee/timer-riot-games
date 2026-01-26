import axios from 'axios';
import * as cheerio from 'cheerio';

const TFT_CATEGORY_URL = 'https://support-teamfighttactics.riotgames.com/hc/en-us/categories/1500001988861';
const LORE_LEGENDS_TITLE = 'Teamfight Tactics - Lore & Legends Part I';

export interface TftSupportSeasonData {
  startDate: string;
  endDate: string;
  seasonName: string;
}

async function fetchHtml(url: string): Promise<string> {
  const response = await axios.get(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
    timeout: 15000,
    maxRedirects: 5,
  });

  return response.data;
}

async function findLoreLegendsArticleUrl(): Promise<string | null> {
  try {
    const html = await fetchHtml(TFT_CATEGORY_URL);
    const $ = cheerio.load(html);

    // Zendesk suele usar listas de artículos con estos selectores; probamos varios
    let url: string | undefined;

    $('a').each((_, el) => {
      const link = $(el);
      const text = link.text().trim();

      if (!text) return;

      if (text.includes(LORE_LEGENDS_TITLE)) {
        url = link.attr('href') || undefined;
        return false; // break
      }
    });

    if (!url) {
      console.warn('⚠️ No se encontró el enlace a Lore & Legends en la categoría TFT (puede que haya cambiado el título o el HTML).');
      return null;
    }

    if (url.startsWith('http')) return url;

    return `https://support-teamfighttactics.riotgames.com${url}`;
  } catch (error) {
    console.error('❌ Error buscando el artículo de Lore & Legends en el soporte de TFT:', error);
    return null;
  }
}

function extractDatesFromArticleText(text: string): { startDate?: string; endDate?: string } {
  // Nota: sin poder ver el HTML en este entorno, usamos heurísticas genéricas;
  // es posible que necesites ajustar estas regex cuando pruebes en local.

  const monthNames =
    '(January|February|March|April|May|June|July|August|September|October|November|December)';

  const datePattern = `${monthNames}\\s+([0-9]{1,2}),\\s+([0-9]{4})`; // "January 8, 2025"

  const patterns = [
    // "starts on January 8, 2025" / "start on January 8, 2025"
    new RegExp(`(?:(?:starts|start) on|begin[s]?:?)\\s+${datePattern}`, 'i'),
    // "ends on January 8, 2025" / "end on January 8, 2025"
    new RegExp(`(?:(?:ends|end) on|until|through)\\s+${datePattern}`, 'i'),
  ];

  const lower = text.toLowerCase();

  let startDate: string | undefined;
  let endDate: string | undefined;

  const sentences = text.split(/\n+|\.|!/); // cortar por frases simples

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    // Buscar frase de inicio
    if (!startDate && /start|begin/i.test(trimmed)) {
      const match = trimmed.match(new RegExp(datePattern, 'i'));
      if (match) {
        const [, month, day, year] = match;
        const iso = new Date(`${month} ${day}, ${year} 00:00:00 UTC`).toISOString();
        startDate = iso;
        continue;
      }
    }

    // Buscar frase de fin
    if (!endDate && /end|until|through|conclude/i.test(trimmed)) {
      const match = trimmed.match(new RegExp(datePattern, 'i'));
      if (match) {
        const [, month, day, year] = match;
        // Usamos fin de día aproximado 23:59:59 UTC
        const iso = new Date(`${month} ${day}, ${year} 23:59:59 UTC`).toISOString();
        endDate = iso;
        continue;
      }
    }
  }

  // Fallback muy genérico: primeras dos fechas que aparezcan en el texto
  if (!startDate || !endDate) {
    const allMatches = [...text.matchAll(new RegExp(datePattern, 'gi'))];
    if (allMatches.length >= 2) {
      if (!startDate) {
        const [, m1, d1, y1] = allMatches[0];
        startDate = new Date(`${m1} ${d1}, ${y1} 00:00:00 UTC`).toISOString();
      }
      if (!endDate) {
        const [, m2, d2, y2] = allMatches[allMatches.length - 1];
        endDate = new Date(`${m2} ${d2}, ${y2} 23:59:59 UTC`).toISOString();
      }
    }
  }

  return { startDate, endDate };
}

export async function getLoreLegendsDatesFromSupport(): Promise<TftSupportSeasonData | null> {
  const articleUrl = await findLoreLegendsArticleUrl();
  if (!articleUrl) return null;

  try {
    const html = await fetchHtml(articleUrl);
    const $ = cheerio.load(html);

    // Cuerpo principal típico de Zendesk
    const bodySelectors = [
      '.article-body',
      '#article-body',
      'article',
      '.article',
      '.article-content',
    ];

    let text = '';

    for (const selector of bodySelectors) {
      const el = $(selector);
      if (el.length > 0) {
        text = el.text().trim();
        if (text.length > 200) break;
      }
    }

    if (!text || text.length < 100) {
      // Fallback: todos los párrafos
      const paragraphs: string[] = [];
      $('p').each((_, p) => {
        const t = $(p).text().trim();
        if (t.length > 30) paragraphs.push(t);
      });
      text = paragraphs.join('\n\n');
    }

    if (!text) {
      console.warn('⚠️ No se pudo extraer texto suficiente del artículo de Lore & Legends.');
      return null;
    }

    const { startDate, endDate } = extractDatesFromArticleText(text);

    if (!startDate || !endDate) {
      console.warn('⚠️ No se pudieron detectar fechas de inicio/fin en el artículo de Lore & Legends.');
      return null;
    }

    return {
      startDate,
      endDate,
      seasonName: LORE_LEGENDS_TITLE,
    };
  } catch (error) {
    console.error('❌ Error extrayendo fechas de Lore & Legends desde soporte TFT:', error);
    return null;
  }
}
