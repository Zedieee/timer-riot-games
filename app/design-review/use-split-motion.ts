'use client';

import { useEffect, useRef, type RefObject } from 'react';
import type { gsap } from 'gsap';
import type { RankedPeriod } from './ranked-preview-clock';

export function useSplitMotion(enabled: boolean, period: RankedPeriod, target: RefObject<HTMLDivElement | null>) {
  const previousPeriod = useRef(period);

  useEffect(() => {
    const changed = previousPeriod.current !== period;
    previousPeriod.current = period;
    const element = target.current;
    if (!enabled || !changed || !element) return;

    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches) return;

    const selectedAt = performance.now();
    let cancelled = false;
    let tween: ReturnType<typeof gsap.fromTo> | undefined;

    function cancel() {
      cancelled = true;
      tween?.revert();
    }

    motion.addEventListener('change', cancel);
    void import('gsap').then(({ gsap: engine }) => {
      // Keep the new time visible immediately, even on a slow first module load.
      if (cancelled || !motion.matches || performance.now() - selectedAt > 180) return;
      tween = engine.fromTo(element, { y: 4, opacity: 0.92 }, {
        y: 0,
        opacity: 1,
        duration: 0.16,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }).catch(() => {
      // The selected countdown already rendered and remains usable.
    });

    return () => {
      motion.removeEventListener('change', cancel);
      cancel();
    };
  }, [enabled, period, target]);
}
