'use client';

import { useEffect, useState } from 'react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface SimpleTimerProps {
  endDate: string;
  transparent?: boolean;
}

export default function SimpleTimer({ endDate, transparent = false }: SimpleTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(endDate);
      
      if (now >= end) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      const totalSeconds = Math.floor((end.getTime() - now.getTime()) / 1000);
      const days = Math.floor(totalSeconds / (24 * 60 * 60));
      const hours = Math.floor((totalSeconds % (24 * 60 * 60)) / (60 * 60));
      const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
      const seconds = totalSeconds % 60;

      return { days, hours, minutes, seconds };
    };

    const updateTime = () => {
      Promise.resolve().then(() => {
        setTimeLeft(calculateTimeLeft());
      });
    };

    updateTime();

    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, [endDate, mounted]);

  if (!mounted) {
    return null;
  }

  return (
    <div className="flex justify-center gap-4 md:gap-6">
      <div className="text-center">
        <div className={`text-5xl md:text-7xl font-bold tabular-nums ${transparent ? 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#F0E6D2]'}`} style={{ letterSpacing: '-0.04em' }}>
          {timeLeft.days}
          <span className={`text-2xl md:text-3xl font-semibold ${transparent ? 'text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#A09B8C]'}`} style={{ letterSpacing: '0.05em' }}>D</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-5xl md:text-7xl font-bold tabular-nums ${transparent ? 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#F0E6D2]'}`} style={{ letterSpacing: '-0.04em' }}>
          {timeLeft.hours}
          <span className={`text-2xl md:text-3xl font-semibold ${transparent ? 'text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#A09B8C]'}`} style={{ letterSpacing: '0.05em' }}>H</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-5xl md:text-7xl font-bold tabular-nums ${transparent ? 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#F0E6D2]'}`} style={{ letterSpacing: '-0.04em' }}>
          {timeLeft.minutes}
          <span className={`text-2xl md:text-3xl font-semibold ${transparent ? 'text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#A09B8C]'}`} style={{ letterSpacing: '0.05em' }}>M</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-5xl md:text-7xl font-bold tabular-nums ${transparent ? 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#F0E6D2]'}`} style={{ letterSpacing: '-0.04em' }}>
          {timeLeft.seconds}
          <span className={`text-2xl md:text-3xl font-semibold ${transparent ? 'text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]' : 'text-[#A09B8C]'}`} style={{ letterSpacing: '0.05em' }}>S</span>
        </div>
      </div>
    </div>
  );
}
