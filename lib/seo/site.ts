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

  return {
    ...(input.title ? { title: input.title } : {}),
    ...(input.description ? { description: input.description } : {}),
    ...(input.keywords ? { keywords: input.keywords } : {}),
    alternates: { canonical: url },
    robots: input.robots ?? INDEXABLE_ROBOTS,
    openGraph: input.openGraph ?? {
      url,
      type: 'website',
      ...(input.title ? { title: input.title } : {}),
      ...(input.description ? { description: input.description } : {}),
    },
    ...(input.twitter ? { twitter: input.twitter } : {}),
  };
}
