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
        <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex items-center justify-center text-[#A09B8C]">
          Loading...
        </div>
      }
    >
      <UnsubscribeClient />
    </Suspense>
  );
}
