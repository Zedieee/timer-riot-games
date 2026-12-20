import Link from 'next/link';
import type { Metadata } from 'next';
import { NOINDEX_ROBOTS } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: NOINDEX_ROBOTS,
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-site-canvas flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-bold text-site-text mb-4">404 — Page not found</h1>
      <p className="text-site-muted mb-8">The page you are looking for does not exist or was moved.</p>
      <Link
        href="/"
        className="rounded-full bg-site-accent px-6 py-3 font-semibold text-site-on-accent transition-colors hover:bg-site-text"
      >
        Back to home
      </Link>
    </div>
  );
}
