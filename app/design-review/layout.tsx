import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

export default function DesignReviewLayout({ children }: { children: ReactNode }) {
  const localDevelopment = process.env.NODE_ENV === 'development' && !process.env.VERCEL_ENV;
  if (!localDevelopment && process.env.VERCEL_TARGET_ENV !== 'staging') notFound();

  return children;
}
