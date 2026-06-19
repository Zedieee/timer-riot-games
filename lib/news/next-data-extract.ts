import * as cheerio from 'cheerio';

function htmlToText(html: string): string {
  const $ = cheerio.load(html);
  $('script, style, noscript').remove();
  return $.text().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function pushHtmlCandidate(value: unknown, out: string[]): void {
  if (typeof value !== 'string' || value.length < 80) return;
  if (!value.includes('<') && value.length < 400) return;
  out.push(value);
}

function collectHtmlBodies(obj: unknown, out: string[], depth = 0): void {
  if (depth > 14 || !obj) return;

  if (typeof obj === 'string') {
    pushHtmlCandidate(obj, out);
    return;
  }

  if (Array.isArray(obj)) {
    for (const item of obj) collectHtmlBodies(item, out, depth + 1);
    return;
  }

  if (typeof obj !== 'object') return;

  const record = obj as Record<string, unknown>;

  if (typeof record.body === 'string') pushHtmlCandidate(record.body, out);
  if (typeof record.html === 'string') pushHtmlCandidate(record.html, out);
  if (typeof record.content === 'string') pushHtmlCandidate(record.content, out);

  if (record.richText && typeof record.richText === 'object') {
    const richText = record.richText as Record<string, unknown>;
    if (typeof richText.body === 'string') pushHtmlCandidate(richText.body, out);
  }

  if (record.description && typeof record.description === 'object') {
    const description = record.description as Record<string, unknown>;
    if (typeof description.body === 'string') pushHtmlCandidate(description.body, out);
  }

  for (const key of ['blades', 'modules', 'elements', 'items', 'children']) {
    if (Array.isArray(record[key])) {
      for (const item of record[key] as unknown[]) collectHtmlBodies(item, out, depth + 1);
    }
  }
}

function mergeHtmlChunks(chunks: string[]): string {
  const unique = [...new Set(chunks)];
  const textParts = unique
    .map(htmlToText)
    .filter((text) => text.length > 80)
    .sort((a, b) => b.length - a.length);

  if (textParts.length === 0) return '';

  const primary = textParts[0];
  const extras = textParts
    .slice(1, 4)
    .filter((part) => part.length > 300 && !primary.includes(part.slice(0, 120)));

  return [primary, ...extras].join('\n\n').trim();
}

/** Extract article body from Next.js __NEXT_DATA__ (Riot news, many third-party Next sites). */
export function extractArticleFromNextData(html: string): {
  title?: string;
  content?: string;
  date?: string;
} | null {
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) return null;

  let data: unknown;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return null;
  }

  const pageProps = (data as { props?: { pageProps?: Record<string, unknown> } }).props?.pageProps;
  if (!pageProps) return null;

  const page = pageProps.page as Record<string, unknown> | undefined;
  const title = typeof page?.title === 'string' ? page.title : undefined;
  const date =
    typeof page?.displayedPublishDate === 'string'
      ? page.displayedPublishDate
      : typeof pageProps.meta === 'object' &&
          pageProps.meta &&
          typeof (pageProps.meta as Record<string, unknown>).publishedAt === 'string'
        ? ((pageProps.meta as Record<string, unknown>).publishedAt as string)
        : undefined;

  const htmlChunks: string[] = [];
  if (typeof page?.description === 'string' && page.description.length > 40) {
    htmlChunks.push(page.description);
  }
  if (page) collectHtmlBodies(page, htmlChunks);

  const content = mergeHtmlChunks(htmlChunks);
  if (content.length < 200) return null;

  return {
    title,
    content: content.substring(0, 15000),
    date,
  };
}
