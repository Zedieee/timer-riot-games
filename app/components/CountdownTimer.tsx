'use client';

import { useEffect, useState } from 'react';
import { formatSplitLabel, getSplitByNumber } from '@/lib/splits';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface SplitDefinition {
  splitNumber: number;
  splitName: string | null;
  startDate: string;
  endDate: string;
}

interface SplitProgressState extends SplitDefinition {
  widthPercent: number;
  progressPercent: number;
  isCurrent: boolean;
}

interface CountdownTimerProps {
  startDate: string;
  endDate: string;
  seasonName: string;
  splits?: SplitDefinition[];
  defaultSplitNumber?: number;
}

export default function CountdownTimer({ startDate, endDate, seasonName, splits, defaultSplitNumber }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [progress, setProgress] = useState(0);
  const [splitProgress, setSplitProgress] = useState<SplitProgressState[] | null>(null);
  const [currentSplitLabel, setCurrentSplitLabel] = useState<string | null>(null);
  const [targetEndDate, setTargetEndDate] = useState<string>(endDate);
  const [targetLabel, setTargetLabel] = useState<string>('season');
  const [selectedSplitNumber, setSelectedSplitNumber] = useState<number | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(targetEndDate);
      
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

    const calculateSplitsProgress = () => {
      if (!splits || splits.length === 0) {
        return { states: null as SplitProgressState[] | null, label: null as string | null };
      }

      const seasonStart = new Date(startDate);
      const end = new Date(endDate);
      const total = end.getTime() - seasonStart.getTime();

      if (total <= 0) {
        return { states: null as SplitProgressState[] | null, label: null as string | null };
      }

      const now = new Date();

      const states: SplitProgressState[] = splits.map((split) => {
        const splitStart = new Date(split.startDate);
        const splitEnd = new Date(split.endDate);
        const duration = Math.max(splitEnd.getTime() - splitStart.getTime(), 0);

        const widthPercent = duration > 0 ? (duration / total) * 100 : 0;

        let progressPercent = 0;
        if (duration > 0) {
          if (now >= splitEnd) {
            progressPercent = 100;
          } else if (now <= splitStart) {
            progressPercent = 0;
          } else {
            progressPercent = ((now.getTime() - splitStart.getTime()) / duration) * 100;
          }
        }

        const isCurrent = now >= splitStart && now < splitEnd;

        return {
          ...split,
          widthPercent: Math.min(Math.max(widthPercent, 0), 100),
          progressPercent: Math.min(Math.max(progressPercent, 0), 100),
          isCurrent,
        };
      });

      const current = states.find((s) => s.isCurrent) || states[states.length - 1];

      const label = current
        ? `Split ${current.splitNumber}${current.splitName ? ` · ${current.splitName}` : ''}`
        : null;

      return { states, label };
    };

    // Usar Promise para evitar el warning
    const updateTime = () => {
      Promise.resolve().then(() => {
        setTimeLeft(calculateTimeLeft());
        setProgress(calculateProgress());
        const { states, label } = calculateSplitsProgress();
        setSplitProgress(states);
        setCurrentSplitLabel(label);
      });
    };

    updateTime();

    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
      setProgress(calculateProgress());
      const { states, label } = calculateSplitsProgress();
      setSplitProgress(states);
      setCurrentSplitLabel(label);
    }, 1000);

    return () => clearInterval(interval);
  }, [startDate, endDate, splits, targetEndDate]);

  // Si cambia la fecha de fin global (nueva season), reseteamos el objetivo al final de temporada
  useEffect(() => {
    if (defaultSplitNumber && splits && splits.length > 0) {
      const targetSplit = getSplitByNumber(splits, defaultSplitNumber);
      if (targetSplit) {
        const label = formatSplitLabel(targetSplit) || `Split ${targetSplit.splitNumber}`;
        setTargetEndDate(targetSplit.endDate);
        setTargetLabel(label);
        setSelectedSplitNumber(targetSplit.splitNumber);
        return;
      }
    }

    setTargetEndDate(endDate);
    setTargetLabel('season');
    setSelectedSplitNumber(null);
  }, [defaultSplitNumber, endDate, splits]);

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
        {selectedSplitNumber && targetLabel !== 'season'
          ? `until ${targetLabel} ends`
          : 'until season ends'}
      </p>
      
      {/* Progress Card */}
      <div className="max-w-[600px] w-full mx-auto mb-12 p-8 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl">
        <div className="flex justify-between items-center mb-6">
          <span className="text-sm font-semibold text-[#A09B8C] uppercase tracking-[0.05em]">
            Season Progress
          </span>
          <span className="text-2xl font-bold text-[#C8AA6E] tabular-nums">
            {progress.toFixed(1)}%
          </span>
        </div>
        <div className="h-[6px] bg-[rgba(200,170,110,0.1)] rounded-[3px] overflow-visible relative">
          {splitProgress && splitProgress.length > 0 ? (
            <div className="absolute inset-0 flex">
              {splitProgress.map((split, index) => {
                const startLabel = new Date(
                  index === 0 ? startDate : split.startDate
                ).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });

                const endLabel = new Date(split.endDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={split.splitNumber}
                    className="relative h-full"
                    style={{ flexBasis: `${split.widthPercent}%`, flexGrow: 0, flexShrink: 0 }}
                  >
                    <div className="h-full w-full bg-[rgba(200,170,110,0.15)]" />
                    <div
                      className={`absolute inset-y-0 left-0 bg-gradient-to-r from-[#0BC6E3] to-[#C8AA6E] transition-all duration-1000 ${
                        split.isCurrent ? '' : 'opacity-60'
                      }`}
                      style={{ width: `${split.progressPercent}%` }}
                    />
                    {index < splitProgress.length - 1 && (
                      <div className="absolute right-0 top-0 bottom-0 w-px bg-[rgba(200,170,110,0.35)]" />
                    )}

                    {/* Fecha de inicio al inicio del segmento (solo texto pequeño pegado a la barra) */}
                    {index === 0 && (
                      <div className="absolute -top-5 left-0 text-[10px] text-[#5B5A56]">
                        {startLabel}
                      </div>
                    )}

                    {/* Fecha de fin al final de cada segmento */}
                    <div className="absolute -top-5 right-0 text-[10px] text-[#5B5A56] text-right">
                      {endLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div 
              className="h-full bg-gradient-to-r from-[#0BC6E3] to-[#C8AA6E] rounded-[3px] transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          )}
        </div>

        {splitProgress && splitProgress.length > 0 && (
          <div className="mt-3 flex text-[11px] uppercase tracking-[0.1em] text-[#5B5A56]">
            {splitProgress.map((split) => {
              const endDateShort = new Date(split.endDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });

              const label = formatSplitLabel(split) || `Split ${split.splitNumber}`;

              return (
                <div
                  key={split.splitNumber}
                  className="text-center font-semibold cursor-pointer select-none"
                  style={{ flexBasis: `${split.widthPercent}%`, flexGrow: 0, flexShrink: 0 }}
                  title={`${label} · Ends ${endDateShort} · Click to focus countdown on this split`}
                  onClick={() => {
                    if (selectedSplitNumber === split.splitNumber) {
                      // Si clickea otra vez el mismo split, volvemos al final de temporada
                      setSelectedSplitNumber(null);
                      setTargetEndDate(endDate);
                      setTargetLabel('season');
                    } else {
                      setSelectedSplitNumber(split.splitNumber);
                      setTargetEndDate(split.endDate);
                      setTargetLabel(label);
                    }
                  }}
                >
                  <span
                    className={
                      selectedSplitNumber === split.splitNumber
                        ? 'text-[#C8AA6E]'
                        : split.isCurrent
                        ? 'text-[#C8AA6E]'
                        : 'text-[#5B5A56]'
                    }
                  >
                    {label.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {splitProgress && splitProgress.length > 0 && (
          <div className="mt-3 flex justify-center">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(200,170,110,0.06)] border border-[rgba(200,170,110,0.3)] text-[10px] font-medium text-[#A09B8C]">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8AA6E]" />
              Tap a split name to focus the countdown on that split.
            </span>
          </div>
        )}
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
