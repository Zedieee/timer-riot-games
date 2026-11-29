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
        <div className="min-h-screen bg-[#090B10] flex items-center justify-center text-[#9C978E]">
          Loading...
        </div>
      }
    >
      <UnsubscribeClient />
    </Suspense>
  );
}
