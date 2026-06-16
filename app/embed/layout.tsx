import { NOINDEX_ROBOTS } from '@/lib/seo/site';

export const metadata = {
  robots: NOINDEX_ROBOTS,
};

export default function EmbedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" style={{ background: 'transparent' }}>
      <head>
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body style={{ background: 'transparent', margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
