import AdSense from './AdSense';

/**
 * The two fixed left/right skyscraper ad rails used across the site.
 * Only visible on xl+ screens; renders nothing meaningful on mobile/tablet.
 */
export default function SideRailAds() {
  return (
    <>
      <div className="hidden xl:block">
        <div className="fixed left-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2056946334" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>
      <div className="hidden xl:block">
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2152315107" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>
    </>
  );
}
