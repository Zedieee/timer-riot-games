import Link from 'next/link';
import type { Metadata } from 'next';
import { NOINDEX_ROBOTS } from '@/lib/seo/site';
import styles from './components/ReadingPage.module.css';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: NOINDEX_ROBOTS,
};

export default function NotFound() {
  return (
    <main className={styles.missing}>
      <p className="text-site-accent">EndOfSeasonTracker</p>
      <h1>404 — Page not found</h1>
      <p className="text-site-muted">The page you are looking for does not exist or was moved.</p>
      <nav aria-label="Find a page">
        <Link href="/">Back to home</Link>
        <Link href="/tools">Ranked tools</Link>
      </nav>
    </main>
  );
}
