import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NOINDEX_ROBOTS } from '@/lib/seo/site';
import UnsubscribeClient from './UnsubscribeClient';

export const metadata: Metadata = {
  title: 'Unsubscribe - LoL Season Timer',
  description: 'Unsubscribe from season end reminder emails.',
  robots: NOINDEX_ROBOTS,
};

export default function UnsubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-site-canvas flex items-center justify-center text-site-muted">
          Loading...
        </div>
      }
    >
      <UnsubscribeClient />
    </Suspense>
  );
}
