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
    <div className="flex flex-col items-center gap-8 w-full max-w-2xl">
      <h1 className="text-4xl md:text-5xl font-bold text-white tracking-wider">
        {seasonName}
      </h1>
      
      <div className="bg-linear-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-8 md:p-12 w-full">
        <div className="flex justify-center gap-4 md:gap-8 mb-6">
          <div className="text-center">
            <div className="text-5xl md:text-7xl font-bold text-white">
              {timeLeft.days}
              <span className="text-2xl md:text-3xl text-gray-400">d</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-5xl md:text-7xl font-bold text-white">
              {timeLeft.hours}
              <span className="text-2xl md:text-3xl text-gray-400">h</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-5xl md:text-7xl font-bold text-white">
              {timeLeft.minutes}
              <span className="text-2xl md:text-3xl text-gray-400">m</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-5xl md:text-7xl font-bold text-white">
              {timeLeft.seconds}
              <span className="text-2xl md:text-3xl text-gray-400">s</span>
            </div>
          </div>
        </div>
        
        <p className="text-center text-gray-300 text-lg mb-6">
          {timeLeft.days} days until season ends
        </p>
        
        {/* Barra de progreso */}
        <div className="w-full bg-slate-700/50 rounded-full h-3 overflow-hidden">
          <div 
            className="h-full bg-linear-to-r from-blue-500 via-purple-500 to-pink-500 transition-all duration-1000 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex justify-between mt-2 text-sm text-gray-400">
          <span>Season Progress</span>
          <span>{progress.toFixed(1)}%</span>
        </div>
      </div>
      
      <div className="text-center text-gray-400 text-sm">
        <p>League of Legends {seasonName} started {new Date(startDate).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric'
        })}</p>
        <p>Ends: {new Date(endDate).toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        })}</p>
      </div>
    </div>
  );
}
