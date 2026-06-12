import axios from 'axios';
import { generateImagePublicId, isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import type { HeroImage } from '@/lib/sanity/queries';
import { isValidRemoteImageUrl, resolveAbsoluteImageUrl } from './image-url';
import { PLACEHOLDER_IMAGES, type NewsCategory } from './types';

function placeholderHeroImage(category: NewsCategory, title: string): HeroImage {
  return {
    url: PLACEHOLDER_IMAGES[category],
    alt: title,
  };
}

function decodeNextImageParam(raw: string): string | undefined {
  try {
    const decoded = decodeURIComponent(raw.replace(/&amp;/g, '&'));
    return isValidRemoteImageUrl(decoded) ? decoded : undefined;
  } catch {
    return undefined;
  }
}

/** Extract hero image from raw HTML (og tags, merch Next.js image proxy, JSON-LD). */
export function extractHeroImageFromHtml(html: string, pageUrl: string): string | undefined {
  const ogMatch =
    html.match(/property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i);
  const twitterMatch =
    html.match(/name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i);

  for (const raw of [ogMatch?.[1], twitterMatch?.[1]]) {
    if (!raw) continue;
    const resolved = resolveAbsoluteImageUrl(raw, pageUrl);
    if (resolved) return resolved;
  }

  const nextImageMatch = html.match(
    /\/_next\/image\/\?url=([^"'\s>]+consumer_products[^"'\s>]+)/i
  );
  if (nextImageMatch?.[1]) {
    const decoded = decodeNextImageParam(nextImageMatch[1]);
    if (decoded) return decoded;
  }

  const jsonLdBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  for (const block of jsonLdBlocks) {
    try {
      const parsed = JSON.parse(block[1]);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item['@type'] !== 'Product' || !item.image) continue;
        const image = Array.isArray(item.image) ? item.image[0] : item.image;
        const resolved = resolveAbsoluteImageUrl(String(image), pageUrl);
        if (resolved) return resolved;
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }

  return undefined;
}

export function isMerchProductUrl(url: string): boolean {
  return url.includes('merch.riotgames.com') && url.includes('/product/');
}

export async function resolveHeroImage(options: {
  scrapedImage?: string;
  listThumbnail?: string;
  category: NewsCategory;
  title: string;
  slugSeed: string;
  pageUrl?: string;
  overwriteCloudinary?: boolean;
}): Promise<HeroImage> {
  const baseUrl = options.pageUrl || process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
  const skipListThumbnail = options.pageUrl ? isMerchProductUrl(options.pageUrl) : false;

  const pageHeroImage = options.pageUrl ? await fetchPageHeroImage(options.pageUrl) : undefined;

  const candidates = [
    pageHeroImage,
    options.scrapedImage,
    skipListThumbnail ? undefined : options.listThumbnail,
  ]
    .map((url) => (url ? resolveAbsoluteImageUrl(url, baseUrl) : undefined))
    .filter(isValidRemoteImageUrl);

  const uniqueCandidates = [...new Set(candidates)];

  if (isCloudinaryConfigured()) {
    for (const candidate of uniqueCandidates) {
      try {
        const publicId = generateImagePublicId(options.slugSeed);
        const uploaded = await uploadImageToCloudinary(
          candidate,
          `lol-news/${options.category}`,
          publicId,
          options.overwriteCloudinary
        );
        if (uploaded && isValidRemoteImageUrl(uploaded)) {
          return { url: uploaded, alt: options.title };
        }
      } catch {
        // Try next candidate or fall back to placeholder
      }
    }
  } else {
    const direct = uniqueCandidates[0];
    if (direct) {
      return { url: direct, alt: options.title };
    }
  }

  return placeholderHeroImage(options.category, options.title);
}

export async function fetchPageHeroImage(pageUrl: string): Promise<string | undefined> {
  try {
    const response = await axios.get(pageUrl, {
      timeout: 12000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    return extractHeroImageFromHtml(response.data as string, pageUrl);
  } catch {
    return undefined;
  }
}

/** @deprecated Use fetchPageHeroImage */
export async function fetchOgImage(pageUrl: string): Promise<string | undefined> {
  return fetchPageHeroImage(pageUrl);
}
