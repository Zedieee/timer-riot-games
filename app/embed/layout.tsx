import { NOINDEX_ROBOTS } from '@/lib/seo/site';

export const metadata = {
  robots: NOINDEX_ROBOTS,
};

export default function EmbedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
