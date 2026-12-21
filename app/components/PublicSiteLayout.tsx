import { Analytics } from '@vercel/analytics/react';
import Script from 'next/script';
import AnnouncementBanner from './AnnouncementBanner';
import Navigation from './Navigation';
import SiteFooter from './SiteFooter';

export default function PublicSiteLayout({ children, ads = true }: { children: React.ReactNode; ads?: boolean }) {
  const adClient = ads ? process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID : undefined;
  return (
    <div className="flex min-h-screen flex-col bg-site-canvas" data-public-site>
      {adClient && (
        <Script id="site-adsense" strategy="afterInteractive" crossOrigin="anonymous"
          src={'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(adClient)} />
      )}
      <AnnouncementBanner />
      <Navigation />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      <SiteFooter year={new Date().getUTCFullYear()} />
      <Analytics />
    </div>
  );
}
