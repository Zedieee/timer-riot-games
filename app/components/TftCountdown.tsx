'use client';

import { useEffect, useState } from 'react';
import { CountdownDigits, CountdownProgress } from '../design-system/countdown';
import { countdownState } from '../design-system/countdown-state';
import card from './RankedCountdownCard.module.css';

export default function TftCountdown({ start, end, initialNow, estimated }: {
  start: number;
  end: number;
  initialNow: number;
  estimated: boolean;
}) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < end) timeout = setTimeout(tick, Math.min(1000, end - current));
    };
    timeout = setTimeout(tick, 0);
    return () => clearTimeout(timeout);
  }, [end]);

  const { phase, units, progress } = countdownState(start, end, now, 1);
  const complete = phase === 'complete';
  const status = estimated
    ? (complete ? 'Estimated end reached. Check the latest schedule.' : 'Time to estimated set end')
    : (complete ? 'Set ended' : 'Set ends in');

  return (
    <>
      <p role="status" className={card.status}>
        <span className={card.signal} data-complete={complete} aria-hidden="true" />{status}
      </p>
      <CountdownDigits className={card.digits} units={units} />
      <div className={card.progress}>
        <CountdownProgress label="Set progress" value={progress} />
      </div>
    </>
  );
}
