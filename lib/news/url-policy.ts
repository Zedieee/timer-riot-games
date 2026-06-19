/** URLs the news pipeline cannot turn into text articles. */
export function getUnsupportedNewsReason(url: string): string | null {
  const lower = url.toLowerCase();

  if (lower.includes('youtube.com/') || lower.includes('youtu.be/')) {
    return 'YouTube videos cannot be scraped into articles';
  }

  if (lower.includes('merch.riotgames.com') && lower.includes('/product/')) {
    return 'Merch product pages are not news articles';
  }

  if (lower.includes('twitter.com/') || lower.includes('x.com/')) {
    return 'Social post URLs cannot be scraped into articles';
  }

  if (isRiotGlobalHubNewsUrl(url)) {
    return 'Riot global hub pages are video-only — use game subdomain news URLs';
  }

  return null;
}

export function isSupportedNewsUrl(url: string): boolean {
  return getUnsupportedNewsReason(url) === null;
}

/** Detect Riot global news pages that are video-only (no article body). */
export function getVideoOnlyReasonFromHtml(html: string): string | null {
  const ogType =
    html.match(/property=["']og:type["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/content=["']([^"']+)["'][^>]+property=["']og:type["']/i)?.[1];

  if (ogType === 'video.other' || ogType === 'video') {
    return 'Riot video article (no text body to publish)';
  }

  if (html.includes('"@type":"VideoObject"') || html.includes('"@type": "VideoObject"')) {
    return 'Riot video article (no text body to publish)';
  }

  const blocks = [
    ...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  ];

  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1]);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item['@type'] === 'VideoObject') {
          return 'Riot video article (no text body to publish)';
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  return null;
}

/** Riot global hub is mostly YouTube embeds — game subdomains have real articles. */
export function isRiotGlobalHubNewsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'www.riotgames.com' && parsed.pathname.startsWith('/en/news/');
  } catch {
    return url.includes('www.riotgames.com/en/news/');
  }
}
