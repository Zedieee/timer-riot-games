import type { Metadata } from 'next';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com'
).replace(/\/$/, '');

export const SITE_NAME = 'LoL Season Timer';

export function absoluteUrl(path: string = '/'): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

/** Share card generated from the page title. News articles pass their own image instead. */
export function shareImage(title: string): string {
  const params = new URLSearchParams({ title, category: 'riot' });
  return absoluteUrl(`/api/og?${params.toString()}`);
}

function shareImageMeta(title: string) {
  return [{ url: shareImage(title), width: 1200, height: 630, alt: title }];
}

export const INDEXABLE_ROBOTS: Metadata['robots'] = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true },
};

export const NOINDEX_ROBOTS: Metadata['robots'] = {
  index: false,
  follow: false,
  googleBot: { index: false, follow: false },
};

export function pageMetadata(input: {
  title?: string;
  description?: string;
  path: string;
  robots?: Metadata['robots'];
  openGraph?: Metadata['openGraph'];
  twitter?: Metadata['twitter'];
  keywords?: Metadata['keywords'];
}): Metadata {
  const url = absoluteUrl(input.path);
  const title = input.title;
  const images = title ? shareImageMeta(title) : undefined;
  const callerHasImages = Boolean(
    input.openGraph && 'images' in input.openGraph && input.openGraph.images
  );

  return {
    ...(title ? { title } : {}),
    ...(input.description ? { description: input.description } : {}),
    ...(input.keywords ? { keywords: input.keywords } : {}),
    alternates: { canonical: url },
    robots: input.robots ?? INDEXABLE_ROBOTS,
    openGraph: {
      url,
      type: 'website',
      siteName: SITE_NAME,
      ...(title ? { title } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...input.openGraph,
      ...(!callerHasImages && images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      ...(title ? { title } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...input.twitter,
      ...(!input.twitter?.images && images ? { images: images.map((image) => image.url) } : {}),
    },
  };
}
