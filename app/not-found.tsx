import Link from 'next/link';
import type { Metadata } from 'next';
import { NOINDEX_ROBOTS } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: NOINDEX_ROBOTS,
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-bold text-[#F0E6D2] mb-4">404 — Page not found</h1>
      <p className="text-[#A09B8C] mb-8">The page you are looking for does not exist or was moved.</p>
      <Link
        href="/"
        className="bg-[#C8AA6E] hover:bg-[#D4B574] text-black font-bold px-6 py-3 rounded-lg transition-colors"
      >
        Back to home
      </Link>
    </div>
  );
}
