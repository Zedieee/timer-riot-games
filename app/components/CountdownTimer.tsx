'use client';

import { useEffect, useState } from 'react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface CountdownTimerProps {
  startDate: string;
  endDate: string;
  seasonName: string;
}

export default function CountdownTimer({ startDate, endDate, seasonName }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Marcar como montado de forma asíncrona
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

    const calculateProgress = () => {
      const seasonStart = new Date(startDate);
      const now = new Date();
      const end = new Date(endDate);
      
      const total = end.getTime() - seasonStart.getTime();
      const elapsed = now.getTime() - seasonStart.getTime();
      
      return Math.min(Math.max((elapsed / total) * 100, 0), 100);
    };

    // Usar Promise para evitar el warning
    const updateTime = () => {
      Promise.resolve().then(() => {
        setTimeLeft(calculateTimeLeft());
        setProgress(calculateProgress());
      });
    };

    updateTime();

    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
      setProgress(calculateProgress());
    }, 1000);

    return () => clearInterval(interval);
  }, [startDate, endDate, mounted]);

  if (!mounted) {
    return null; // Evitar hidratación mismatch
  }

  return (
    <div className="flex flex-col items-center w-full text-center mb-12">
      {/* Season Badge */}
      <div className="inline-block mb-12">
        <span className="text-sm font-bold tracking-[0.15em] text-[#C8AA6E] px-5 py-2 border border-[rgba(200,170,110,0.12)] rounded-full bg-[rgba(200,170,110,0.05)]">
          {seasonName.toUpperCase()}
        </span>
      </div>
      
      {/* Countdown */}
      <div className="flex justify-center gap-8 md:gap-12 mb-6 flex-wrap">
        <div className="flex flex-col items-center gap-3">
          <div className="text-7xl md:text-[5rem] font-extrabold leading-none tracking-[-0.04em] text-[#F0E6D2] tabular-nums">
            {timeLeft.days}
          </div>
          <div className="text-sm font-semibold text-[#5B5A56] uppercase tracking-[0.05em]">
            Days
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="text-7xl md:text-[5rem] font-extrabold leading-none tracking-[-0.04em] text-[#F0E6D2] tabular-nums">
            {String(timeLeft.hours).padStart(2, '0')}
          </div>
          <div className="text-sm font-semibold text-[#5B5A56] uppercase tracking-[0.05em]">
            Hours
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="text-7xl md:text-[5rem] font-extrabold leading-none tracking-[-0.04em] text-[#F0E6D2] tabular-nums">
            {String(timeLeft.minutes).padStart(2, '0')}
          </div>
          <div className="text-sm font-semibold text-[#5B5A56] uppercase tracking-[0.05em]">
            Minutes
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="text-7xl md:text-[5rem] font-extrabold leading-none tracking-[-0.04em] text-[#F0E6D2] tabular-nums">
            {String(timeLeft.seconds).padStart(2, '0')}
          </div>
          <div className="text-sm font-semibold text-[#5B5A56] uppercase tracking-[0.05em]">
            Seconds
          </div>
        </div>
      </div>
      
      <p className="text-base text-[#A09B8C] font-medium mb-16">
        until season ends
      </p>
      
      {/* Progress Card */}
      <div className="max-w-[600px] w-full mx-auto mb-12 p-8 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-semibold text-[#A09B8C] uppercase tracking-[0.05em]">
            Season Progress
          </span>
          <span className="text-2xl font-bold text-[#C8AA6E] tabular-nums">
            {progress.toFixed(1)}%
          </span>
        </div>
        <div className="h-[6px] bg-[rgba(200,170,110,0.1)] rounded-[3px] overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-[#0BC6E3] to-[#C8AA6E] rounded-[3px] transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      
      {/* Season Dates */}
      <div className="flex justify-center items-center gap-8">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#5B5A56] uppercase tracking-[0.1em]">
            Started
          </span>
          <span className="text-sm font-semibold text-[#A09B8C]">
            {new Date(startDate).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric'
            })}
          </span>
        </div>
        <div className="w-px h-10 bg-[rgba(200,170,110,0.12)]"></div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#5B5A56] uppercase tracking-[0.1em]">
            Ends
          </span>
          <span className="text-sm font-semibold text-[#A09B8C]">
            {new Date(endDate).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric'
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
