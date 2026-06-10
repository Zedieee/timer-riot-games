import axios from 'axios';
import { generateImagePublicId, isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import type { HeroImage } from '@/lib/sanity/queries';
import { PLACEHOLDER_IMAGES, type NewsCategory } from './types';

function absoluteUrl(url: string): string {
  if (url.startsWith('http')) return url;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function placeholderHeroImage(category: NewsCategory, title: string): HeroImage {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
  return {
    url: `${baseUrl}${PLACEHOLDER_IMAGES[category]}`,
    alt: `${title} — ${category} news`,
  };
}

export async function resolveHeroImage(options: {
  scrapedImage?: string;
  listThumbnail?: string;
  category: NewsCategory;
  title: string;
  slugSeed: string;
}): Promise<HeroImage> {
  const candidates = [options.scrapedImage, options.listThumbnail]
    .filter(Boolean)
    .map((url) => absoluteUrl(url!));

  if (isCloudinaryConfigured()) {
    for (const candidate of candidates) {
      try {
        const publicId = generateImagePublicId(options.slugSeed);
        const uploaded = await uploadImageToCloudinary(
          candidate,
          `lol-news/${options.category}`,
          publicId
        );
        if (uploaded) {
          return { url: uploaded, alt: options.title };
        }
      } catch {
        // Try next candidate or fall back to placeholder
      }
    }
  } else if (candidates[0]) {
    return { url: candidates[0], alt: options.title };
  }

  return placeholderHeroImage(options.category, options.title);
}
