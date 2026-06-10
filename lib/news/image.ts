import axios from 'axios';
import { generateImagePublicId, isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import type { HeroImage } from '@/lib/sanity/queries';
import { PLACEHOLDER_IMAGES, type NewsCategory } from './types';

async function isImageReachable(url: string): Promise<boolean> {
  try {
    const response = await axios.head(url, {
      timeout: 8000,
      maxRedirects: 5,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      validateStatus: (status) => status >= 200 && status < 400,
    });
    return Boolean(response.status >= 200 && response.status < 400);
  } catch {
    return false;
  }
}

function absoluteUrl(url: string, baseUrl?: string): string {
  if (url.startsWith('http')) return url;
  if (baseUrl) return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  return url;
}

export async function resolveHeroImage(options: {
  scrapedImage?: string;
  listThumbnail?: string;
  category: NewsCategory;
  title: string;
  slugSeed: string;
}): Promise<HeroImage | null> {
  const candidates = [options.scrapedImage, options.listThumbnail]
    .filter(Boolean)
    .map((url) => absoluteUrl(url!));

  for (const candidate of candidates) {
    if (!(await isImageReachable(candidate))) continue;

    if (isCloudinaryConfigured()) {
      const publicId = generateImagePublicId(options.slugSeed);
      const uploaded = await uploadImageToCloudinary(candidate, `lol-news/${options.category}`, publicId);
      if (uploaded && (await isImageReachable(uploaded))) {
        return { url: uploaded, alt: options.title };
      }
    }

    return { url: candidate, alt: options.title };
  }

  const placeholder = PLACEHOLDER_IMAGES[options.category];
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
  const placeholderUrl = `${baseUrl}${placeholder}`;

  if (isCloudinaryConfigured()) {
    const publicId = generateImagePublicId(`${options.slugSeed}-placeholder`);
    const uploaded = await uploadImageToCloudinary(placeholderUrl, `lol-news/placeholders/${options.category}`, publicId);
    if (uploaded) {
      return { url: uploaded, alt: `${options.title} — ${options.category} news` };
    }
  }

  return {
    url: placeholderUrl,
    alt: `${options.title} — ${options.category} news`,
  };
}
