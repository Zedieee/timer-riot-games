'use client';

import { useSyncExternalStore } from 'react';
import AdSense from './AdSense';
import styles from './SideRailAds.module.css';

// Allow for the 1,280px content width, two 160px units and two 24px edge margins.
const railQuery = '(min-width: 1680px) and (min-height: 640px)';
const slots = [
  { side: 'left', id: '2056946334' },
  { side: 'right', id: '2152315107' },
] as const;

function subscribe(onChange: () => void) {
  const media = window.matchMedia(railQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export default function SideRailAds() {
  const showRails = useSyncExternalStore(subscribe, () => window.matchMedia(railQuery).matches, () => false);
  if (!showRails) return null;

  return slots.map(({ side, id }) => (
    <aside className={styles.rail} key={id} data-site-ad={side} aria-label="Advertisement">
      <AdSense adSlot={id} style={{ display: 'block', width: 160, height: 600 }} />
    </aside>
  ));
}
