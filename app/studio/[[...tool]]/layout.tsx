import { metadata as studioMetadata, viewport as studioViewport } from 'next-sanity/studio';
import { NOINDEX_ROBOTS } from '@/lib/seo/site';

export const metadata = {
  ...studioMetadata,
  robots: NOINDEX_ROBOTS,
};
export const viewport = studioViewport;

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
