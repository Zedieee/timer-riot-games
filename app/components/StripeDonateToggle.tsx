'use client';

import { useEffect, useId, useRef, useState } from 'react';
import StripeBuyButton from './StripeBuyButton';

type StripeDonateToggleProps = {
  label?: string;
};

export default function StripeDonateToggle({ label = 'Support' }: StripeDonateToggleProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (rootRef.current && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-site-info-fill hover:bg-site-info-hover text-site-on-info font-semibold rounded-lg transition-colors duration-200 text-xs cursor-pointer"
      >
        {label}
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute left-0 top-full mt-2 z-50 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-site-contrast/10 bg-site-recessed/60 backdrop-blur-xl p-2 md:left-auto md:right-0"
        >
          <StripeBuyButton variant="nav" />
        </div>
      )}
    </div>
  );
}
