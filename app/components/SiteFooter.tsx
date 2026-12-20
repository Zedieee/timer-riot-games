'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SupportButton from './SupportButton';
import StripeBuyButton from './StripeBuyButton';

export default function SiteFooter({ year }: { year: number }) {
  const isHome = usePathname() === '/';
  return (
    <footer className="mt-8 border-t border-site-contrast/10 px-6 py-8 text-center text-xs text-site-muted">
      <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
        {isHome && <StripeBuyButton variant="footer" />}
        <SupportButton variant="small" />
      </div>
      <nav aria-label="Footer" className="mb-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
        <Link href="/about" className="hover:text-site-accent">About</Link>
        <Link href="/contact" className="hover:text-site-accent">Contact</Link>
        <Link href="/privacy" className="hover:text-site-accent">Privacy Policy</Link>
        <Link href="/terms" className="hover:text-site-accent">Terms of Service</Link>
      </nav>
      {isHome && <p>Live countdown timer for League of Legends ranked season end. Track season progress in real-time.</p>}
      <p>© {year} End of Season Tracker · Not affiliated with Riot Games</p>
    </footer>
  );
}
