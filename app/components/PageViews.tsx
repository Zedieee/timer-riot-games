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
    <div className="inline-flex items-center rounded-full border border-[rgba(200,170,110,0.35)] px-3 py-1 text-[11px] sm:text-xs text-site-accent bg-site-recessed/40">
      <span className="font-semibold">
        {views.toLocaleString()}
      </span>
      <span className="ml-1 uppercase tracking-[0.14em] text-site-muted">
        views
      </span>
    </div>
  );
}
