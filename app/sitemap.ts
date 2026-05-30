import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export const revalidate = 3600; // Revalidar cada hora

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://endofseasontracker.com';

  // URLs estáticas
  const staticRoutes = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/lol-season-end`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.95,
    },
    {
      url: `${baseUrl}/lol-ranked-reset`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/lol-split-end`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/lol-split-1-end`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/lol-split-2-end`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/lol-split-3-end`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/lol-decay-calculator`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.88,
    },
    {
      url: `${baseUrl}/tools/rank-calculator`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.84,
    },
    {
      url: `${baseUrl}/tools/games-calculator`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.84,
    },
    {
      url: `${baseUrl}/lol-season-end-na`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.82,
    },
    {
      url: `${baseUrl}/lol-season-end-euw`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.82,
    },
    {
      url: `${baseUrl}/lol-season-end-lan`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.82,
    },
    {
      url: `${baseUrl}/tft-set-end`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tft-next-set`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.88,
    },
    {
      url: `${baseUrl}/rank-rush`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/news`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
  ];

  // Obtener todos los artículos de noticias
  const { data: articles } = await supabase
    .from('news')
    .select('slug, date')
    .order('date', { ascending: false });

  // URLs dinámicas de artículos
  const articleRoutes = (articles || []).map((article) => ({
    url: `${baseUrl}/news/${article.slug}`,
    lastModified: new Date(article.date),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...articleRoutes];
}
