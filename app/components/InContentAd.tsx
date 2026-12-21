import AdSense from './AdSense';

export function InlineBannerAd({ slot, className }: { slot: string; className: string }) {
  return (
    <div data-site-ad="content" className={`flex justify-center ${className}`}>
      <AdSense compactFallback adSlot={slot} style={{ display: 'block', width: '100%', maxWidth: 728, minHeight: 90 }} />
    </div>
  );
}

/**
 * Responsive in-article ad unit (fluid/native). Unlike the fixed side rails
 * (desktop-only), this renders on every screen size, so it's the unit that
 * actually earns on mobile — where most news/article traffic is.
 */
export default function InContentAd({ className = '' }: { className?: string }) {
  return (
    <div data-site-ad="content" className={`my-8 ${className}`}>
      <span className="mb-1 block text-center text-[10px] uppercase tracking-[0.2em] text-site-dim">
        Advertisement
      </span>
      <AdSense
        compactFallback
        adSlot="8028003136"
        adFormat="fluid"
        adLayout="in-article"
        fullWidthResponsive={false}
        style={{ display: 'block', textAlign: 'center' }}
      />
    </div>
  );
}
