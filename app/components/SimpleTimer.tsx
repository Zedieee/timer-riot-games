'use client';

import { useEffect, useState } from 'react';
import { getRankedEventStatus } from '@/lib/riot/ranked-calendar';

interface SimpleTimerProps {
  endDate: string;
  initialNow: number;
  transparent?: boolean;
  splitNumber?: number;
  closingStartsAt?: number;
}

export default function SimpleTimer({
  endDate, initialNow, transparent = false, splitNumber, closingStartsAt,
}: SimpleTimerProps) {
  const [now, setNow] = useState(initialNow);
  const deadline = Date.parse(endDate);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time < deadline) {
        let delay = Math.min(1000, deadline - time);
        if (closingStartsAt !== undefined && time < closingStartsAt) {
          delay = Math.min(delay, closingStartsAt - time);
        }
        timer = setTimeout(tick, delay);
      }
    };

    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [deadline, closingStartsAt]);

  const status = getRankedEventStatus(endDate, now);
  const remaining = status.phase === 'scheduled' ? status.secondsLeft : 0;
  const label = splitNumber === undefined ? 'Season' : `Split ${splitNumber}`;
  const units = [
    { label: 'D', value: Math.floor(remaining / 86400) },
    { label: 'H', value: Math.floor(remaining / 3600) % 24 },
    { label: 'M', value: Math.floor(remaining / 60) % 60 },
    { label: 'S', value: remaining % 60 },
  ];
  const caption = status.phase === 'pending' ? 'Countdown unavailable'
    : status.phase === 'reached' ? label + ' ended'
      : closingStartsAt !== undefined && now >= closingStartsAt ? label + ' closing' : null;

  return (
    <div className="text-center">
      <div role="timer" className="flex justify-center gap-[min(3vw,1rem)] md:gap-6">
        {units.map(({ label, value }) => (
          <div key={label} className="text-center">
            <div
              className={'font-display text-[min(12vw,3rem)] leading-none md:text-7xl tabular-nums ' +
                (transparent ? 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
                  : label === 'S' ? 'text-[#E0C17A]' : 'text-[#EDE8DC]')}
              style={{ letterSpacing: '-0.04em' }}
            >
              {value}
              <span
                className={'text-[min(5vw,1.5rem)] md:text-3xl font-semibold ' +
                  (transparent ? 'text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#9C978E]')}
                style={{ letterSpacing: '0.05em' }}
              >
                {label}
              </span>
            </div>
          </div>
        ))}
      </div>
      {caption && (
        <p role="status" className={transparent
          ? 'text-sm text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
          : 'text-sm text-[#EDE8DC]'}>
          {caption}
        </p>
      )}
    </div>
  );
}
