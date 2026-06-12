import { createClient, type SanityClient } from '@sanity/client';
import { apiVersion, dataset, projectId } from '@/sanity/env';

export function getWriteClient(): SanityClient {
  const token = process.env.SANITY_API_WRITE_TOKEN;

  if (!token || !projectId) {
    throw new Error('Sanity write client not configured (SANITY_API_WRITE_TOKEN / NEXT_PUBLIC_SANITY_PROJECT_ID)');
  }

  return createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
  });
}

export async function sourceUrlExists(sourceUrl: string): Promise<boolean> {
  const client = getWriteClient();
  const existing = await client.fetch<{ _id: string } | null>(
    `*[_type == "article" && sourceUrl == $sourceUrl][0]{ _id }`,
    { sourceUrl }
  );
  return Boolean(existing);
}

export async function slugExists(slug: string): Promise<boolean> {
  const client = getWriteClient();
  const existing = await client.fetch<{ _id: string } | null>(
    `*[_type == "article" && slug.current == $slug][0]{ _id }`,
    { slug }
  );
  return Boolean(existing);
}

export async function patchArticleHeroImage(
  id: string,
  heroImage: { url: string; alt: string }
): Promise<void> {
  const client = getWriteClient();
  await client.patch(id).set({ heroImage }).commit();
}
