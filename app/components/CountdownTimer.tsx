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
  isComplete: boolean;
  isUpcoming: boolean;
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
        const isComplete = now >= splitEnd;
        const isUpcoming = now < splitStart;

        return {
          ...split,
          widthPercent: Math.min(Math.max(widthPercent, 0), 100),
          progressPercent: Math.min(Math.max(progressPercent, 0), 100),
          isCurrent,
          isComplete,
          isUpcoming,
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
      <div className="max-w-[640px] w-full mx-auto mb-12 p-6 sm:p-8 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl">
        <div className="flex justify-between items-start gap-4 mb-5">
          <div className="text-left">
            <span className="text-sm font-semibold text-[#A09B8C] uppercase tracking-[0.05em]">
              Season Progress
            </span>
            {currentSplitLabel && (
              <p className="text-xs text-[#5B5A56] mt-1 normal-case tracking-normal">
                Currently in {currentSplitLabel}
              </p>
            )}
          </div>
          <span className="text-2xl font-bold text-[#C8AA6E] tabular-nums shrink-0">
            {progress.toFixed(1)}%
          </span>
        </div>

        {splitProgress && splitProgress.length > 0 ? (
          <>
            {/* Split segments */}
            <div className="flex gap-1.5 items-stretch">
              {splitProgress.map((split, index) => {
                const label = formatSplitLabel(split) || `Split ${split.splitNumber}`;
                const endLabel = new Date(split.endDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={split.splitNumber}
                    className="relative min-w-0"
                    style={{ flexBasis: `${split.widthPercent}%`, flexGrow: 0, flexShrink: 0 }}
                  >
                    <div
                      className={`relative h-3 rounded-full overflow-hidden ${
                        split.isUpcoming
                          ? 'bg-[rgba(255,255,255,0.04)] ring-1 ring-inset ring-[rgba(200,170,110,0.08)]'
                          : 'bg-[rgba(200,170,110,0.08)]'
                      }`}
                    >
                      {split.isComplete && (
                        <div className="absolute inset-0 bg-gradient-to-r from-[#0BC6E3] to-[#0891b2] rounded-full" />
                      )}

                      {split.isCurrent && (
                        <>
                          <div
                            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#C8AA6E] via-[#D4B574] to-[#E8C97A] transition-all duration-1000 shadow-[0_0_12px_rgba(200,170,110,0.35)]"
                            style={{ width: `${split.progressPercent}%` }}
                          />
                          <div
                            className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#F0E6D2] shadow-[0_0_8px_rgba(240,230,210,0.8)] transition-all duration-1000"
                            style={{ left: `calc(${split.progressPercent}% - 4px)` }}
                          />
                        </>
                      )}

                      {split.isUpcoming && (
                        <div className="absolute inset-0 rounded-full bg-[repeating-linear-gradient(90deg,rgba(200,170,110,0.06)_0px,rgba(200,170,110,0.06)_4px,transparent_4px,transparent_8px)]" />
                      )}
                    </div>

                    {/* Junction marker */}
                    {index < splitProgress.length - 1 && (
                      <div
                        className={`absolute -right-[5px] top-1/2 -translate-y-1/2 z-10 w-2.5 h-2.5 rounded-full border-2 ${
                          split.isComplete
                            ? 'bg-[#0BC6E3] border-[#111318]'
                            : split.isCurrent
                              ? 'bg-[#C8AA6E] border-[#111318] shadow-[0_0_6px_rgba(200,170,110,0.6)]'
                              : 'bg-[#1a1f28] border-[rgba(200,170,110,0.2)]'
                        }`}
                      />
                    )}

                    {/* End date under segment */}
                    <div className="mt-2 text-[10px] text-[#5B5A56] text-right truncate">{endLabel}</div>

                    {/* Clickable split label */}
                    <button
                      type="button"
                      className="mt-1 w-full text-left group"
                      title={`${label} · Ends ${endLabel} · Click to focus countdown`}
                      onClick={() => {
                        if (selectedSplitNumber === split.splitNumber) {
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
                        className={`block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] truncate transition-colors ${
                          selectedSplitNumber === split.splitNumber
                            ? 'text-[#C8AA6E]'
                            : split.isCurrent
                              ? 'text-[#F0E6D2] group-hover:text-[#C8AA6E]'
                              : split.isComplete
                                ? 'text-[#0BC6E3]/80 group-hover:text-[#0BC6E3]'
                                : 'text-[#5B5A56] group-hover:text-[#A09B8C]'
                        }`}
                      >
                        {label}
                      </span>
                      <span
                        className={`inline-flex mt-0.5 items-center gap-1 text-[9px] font-semibold uppercase tracking-wider ${
                          split.isComplete
                            ? 'text-[#0BC6E3]/70'
                            : split.isCurrent
                              ? 'text-[#C8AA6E]'
                              : 'text-[#5B5A56]'
                        }`}
                      >
                        {split.isComplete && (
                          <>
                            <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            Done
                          </>
                        )}
                        {split.isCurrent && (
                          <>
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8AA6E] animate-pulse" />
                            Active
                          </>
                        )}
                        {split.isUpcoming && 'Upcoming'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[rgba(200,170,110,0.06)] border border-[rgba(200,170,110,0.2)] text-[10px] font-medium text-[#A09B8C]">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C8AA6E]" />
                Tap a split to focus the countdown
              </span>
            </div>
          </>
        ) : (
          <div className="h-3 bg-[rgba(200,170,110,0.1)] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0BC6E3] to-[#C8AA6E] rounded-full transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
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
