'use client';

import Link from 'next/link';
import { Dialog } from './overlays';
import layout from './legacy-layout.module.css';
import styles from './site-navigation.module.css';

type Destination = { label: string; href: string; current?: boolean };

function NavigationLinks({ destinations }: { destinations: Destination[] }) {
  return (
    <nav aria-label="Main navigation" className={styles.nav}>
      {destinations.map(({ label, href, current }) =>
        <Link key={href} href={href} aria-current={current ? 'page' : undefined}
          onClick={(event) => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
              event.currentTarget.closest('dialog')?.close();
            }
          }}>{label}</Link>,
      )}
    </nav>
  );
}

export function SiteNavigation({ homeHref, destinations, mainId }: {
  homeHref: string;
  destinations: Destination[];
  mainId: string;
}) {
  return (
    <header className={layout.container + ' ' + styles.header}>
      <a className={styles.skip} href={'#' + mainId}>Skip to content</a>
      <Link className={styles.brand} href={homeHref}>End of Season<span>.</span></Link>
      <div className={styles.desktop}><NavigationLinks destinations={destinations} /></div>
      <Dialog className={styles.mobile} label="Menu" title="Navigation" placement="drawer">
        <NavigationLinks destinations={destinations} />
      </Dialog>
    </header>
  );
}
