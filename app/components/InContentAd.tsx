import AdSense from './AdSense';

/**
 * Responsive in-content ad unit. Unlike the fixed side rails (desktop-only),
 * this renders on every screen size, so it's the unit that actually earns on
 * mobile — where most news/article traffic is.
 */
export default function InContentAd({ className = '' }: { className?: string }) {
  return (
    <div className={`my-8 flex flex-col items-center ${className}`}>
      <span className="mb-1 text-[10px] uppercase tracking-[0.2em] text-[#5B5A56]">
        Advertisement
      </span>
      <div className="w-full max-w-[728px]">
        <AdSense
          adSlot="2152315107"
          adFormat="auto"
          fullWidthResponsive
          style={{ display: 'block', minHeight: 100 }}
        />
      </div>
    </div>
  );
}
