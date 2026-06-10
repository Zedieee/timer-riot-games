import axios from 'axios';
import { generateImagePublicId, isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import type { HeroImage } from '@/lib/sanity/queries';
import { PLACEHOLDER_IMAGES, type NewsCategory } from './types';

async function isImageReachable(url: string): Promise<boolean> {
  try {
    // HEAD often fails on Riot/CDN; a small GET is more reliable
    await axios.get(url, {
      timeout: 12000,
      maxRedirects: 5,
      responseType: 'arraybuffer',
      maxContentLength: 256 * 1024,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'image/*,*/*;q=0.8',
      },
      validateStatus: (status) => status >= 200 && status < 400,
    });
    return true;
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
      const uploaded = await uploadImageToCloudinary(
        candidate,
        `lol-news/${options.category}`,
        publicId
      );
      if (uploaded) {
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
    const uploaded = await uploadImageToCloudinary(
      placeholderUrl,
      `lol-news/placeholders/${options.category}`,
      publicId
    );
    if (uploaded) {
      return { url: uploaded, alt: `${options.title} — ${options.category} news` };
    }
  }

  return {
    url: placeholderUrl,
    alt: `${options.title} — ${options.category} news`,
  };
}
