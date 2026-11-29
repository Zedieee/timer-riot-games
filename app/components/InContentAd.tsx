import AdSense from './AdSense';

/**
 * Responsive in-article ad unit (fluid/native). Unlike the fixed side rails
 * (desktop-only), this renders on every screen size, so it's the unit that
 * actually earns on mobile — where most news/article traffic is.
 */
export default function InContentAd({ className = '' }: { className?: string }) {
  return (
    <div className={`my-8 ${className}`}>
      <span className="mb-1 block text-center text-[10px] uppercase tracking-[0.2em] text-[#6E6A63]">
        Advertisement
      </span>
      <AdSense
        adSlot="8028003136"
        adFormat="fluid"
        adLayout="in-article"
        fullWidthResponsive={false}
        style={{ display: 'block', textAlign: 'center' }}
      />
    </div>
  );
}
