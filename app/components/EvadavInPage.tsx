'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

const EVADAV_SCRIPT_SRC =
  'https://kibibe.com/pw/waWQiOjEyMzEwNTQsInNpZCI6MTc5NDgyOCwid2lkIjo3NDM4NDEsInNyYyI6Mn0=eyJ.js';

/** Routes where third-party ad widgets must not load (embeds, CMS, unsubscribe). */
const EXCLUDED_PREFIXES = ['/embed', '/studio', '/unsubscribe'];

function isExcludedPath(pathname: string): boolean {
  return EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Evadav in-page push (secondary network). Loaded only in production and never on
 * embed/studio/unsubscribe routes so AdSense embeds and sensitive flows stay clean.
 */
export default function EvadavInPage() {
  const pathname = usePathname() ?? '';

  if (process.env.NODE_ENV !== 'production') {
    return null;
  }

  if (isExcludedPath(pathname)) {
    return null;
  }

  return (
    <Script
      id="evadav-inpage-push"
      src={EVADAV_SCRIPT_SRC}
      strategy="lazyOnload"
      crossOrigin="anonymous"
    />
  );
}
