'use client';

import { useEffect, useState } from 'react';

interface PageViewsProps {
  slug?: string;
}

export default function PageViews({ slug = 'home' }: PageViewsProps) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchViews() {
      try {
        const res = await fetch(`/api/page-views?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && typeof data.views === 'number') {
          setViews(data.views);
        }
      } catch {
        // silencio: si falla, simplemente no mostramos nada
      }
    }

    fetchViews();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (views === null) return null;

  return (
    <p className="mt-2 text-xs text-[#5B5A56] text-right">
      {views.toLocaleString()} {views === 1 ? 'view' : 'views'}
    </p>
  );
}
