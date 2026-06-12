import axios from 'axios';
import { generateImagePublicId, isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import type { HeroImage } from '@/lib/sanity/queries';
import { isValidRemoteImageUrl, resolveAbsoluteImageUrl } from './image-url';
import { PLACEHOLDER_IMAGES, type NewsCategory } from './types';

function placeholderHeroImage(category: NewsCategory, title: string): HeroImage {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
  return {
    url: `${baseUrl}${PLACEHOLDER_IMAGES[category]}`,
    alt: title,
  };
}

export async function resolveHeroImage(options: {
  scrapedImage?: string;
  listThumbnail?: string;
  category: NewsCategory;
  title: string;
  slugSeed: string;
  pageUrl?: string;
}): Promise<HeroImage> {
  const baseUrl = options.pageUrl || process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';

  const candidates = [options.scrapedImage, options.listThumbnail]
    .map((url) => (url ? resolveAbsoluteImageUrl(url, baseUrl) : undefined))
    .filter(isValidRemoteImageUrl);

  if (isCloudinaryConfigured()) {
    for (const candidate of candidates) {
      try {
        const publicId = generateImagePublicId(options.slugSeed);
        const uploaded = await uploadImageToCloudinary(
          candidate,
          `lol-news/${options.category}`,
          publicId
        );
        if (uploaded && isValidRemoteImageUrl(uploaded)) {
          return { url: uploaded, alt: options.title };
        }
      } catch {
        // Try next candidate or fall back to placeholder
      }
    }
  } else {
    const direct = candidates[0];
    if (direct) {
      return { url: direct, alt: options.title };
    }
  }

  return placeholderHeroImage(options.category, options.title);
}

export async function fetchOgImage(pageUrl: string): Promise<string | undefined> {
  try {
    const response = await axios.get(pageUrl, {
      timeout: 12000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    const html = response.data as string;
    const ogMatch =
      html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const twitterMatch =
      html.match(/name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);

    const candidate = ogMatch?.[1] || twitterMatch?.[1];
    return candidate ? resolveAbsoluteImageUrl(candidate, pageUrl) : undefined;
  } catch {
    return undefined;
  }
}
