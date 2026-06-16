import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/studio/', '/embed', '/embed/'],
      },
      {
        userAgent: 'Mediapartners-Google',
        allow: ['/', '/about', '/contact', '/privacy', '/terms', '/tools'],
        disallow: ['/news', '/api/', '/embed', '/studio/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL.replace(/^https?:\/\//, ''),
  };
}
