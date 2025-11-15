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
    <div className="flex justify-center gap-2 md:gap-4">
      <div className="text-center">
        <div className={`text-4xl md:text-6xl font-bold ${transparent ? 'text-gray-900' : 'text-white'}`}>
          {timeLeft.days}
          <span className={`text-xl md:text-2xl ${transparent ? 'text-gray-600' : 'text-gray-400'}`}>d</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-4xl md:text-6xl font-bold ${transparent ? 'text-gray-900' : 'text-white'}`}>
          {timeLeft.hours}
          <span className={`text-xl md:text-2xl ${transparent ? 'text-gray-600' : 'text-gray-400'}`}>h</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-4xl md:text-6xl font-bold ${transparent ? 'text-gray-900' : 'text-white'}`}>
          {timeLeft.minutes}
          <span className={`text-xl md:text-2xl ${transparent ? 'text-gray-600' : 'text-gray-400'}`}>m</span>
        </div>
      </div>
      <div className="text-center">
        <div className={`text-4xl md:text-6xl font-bold ${transparent ? 'text-gray-900' : 'text-white'}`}>
          {timeLeft.seconds}
          <span className={`text-xl md:text-2xl ${transparent ? 'text-gray-600' : 'text-gray-400'}`}>s</span>
        </div>
      </div>
    </div>
  );
}
