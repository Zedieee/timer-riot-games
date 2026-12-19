'use client';

import { useEffect, useState } from 'react';
import { formatSplitLabel, getSplitByNumber } from '@/lib/splits';
import { getRanked2026Status, type RankedCountdownCutoff } from '@/lib/riot/ranked-calendar';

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
  timeZone?: string;
  rankedCutoff?: RankedCountdownCutoff;
  initialNow?: number;
}

function getTimeLeft(endDate: string, now: number, round: (value: number) => number): TimeLeft {
  const seconds = Math.max(0, round((Date.parse(endDate) - now) / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}

export default function CountdownTimer({
  startDate, endDate, seasonName, splits, defaultSplitNumber, timeZone, rankedCutoff, initialNow,
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    rankedCutoff && initialNow !== undefined
      ? getTimeLeft(endDate, initialNow, Math.ceil)
      : { days: 0, hours: 0, minutes: 0, seconds: 0 }
  );
  const [progress, setProgress] = useState(0);
  const [splitProgress, setSplitProgress] = useState<SplitProgressState[] | null>(null);
  const [currentSplitLabel, setCurrentSplitLabel] = useState<string | null>(null);
  const [targetEndDate, setTargetEndDate] = useState<string>(endDate);
  const [targetLabel, setTargetLabel] = useState<string>('season');
  const [selectedSplitNumber, setSelectedSplitNumber] = useState<number | null>(null);
  const [now, setNow] = useState(initialNow);
  const rankedStatus = rankedCutoff && now !== undefined ? getRanked2026Status(rankedCutoff, now) : undefined;
  const showingRankedCutoff = selectedSplitNumber === null || selectedSplitNumber === rankedCutoff?.finalSplit;
  const rankedMessages = { ended: 'Ranked 2026 has ended', closing: 'Ranked 2026 is closing', 'before-close': null };
  const rankedStatusMessage = showingRankedCutoff && rankedStatus ? rankedMessages[rankedStatus.phase] : null;

  useEffect(() => {
    const calculateTimeLeft = () =>
      getTimeLeft(targetEndDate, Date.now(), rankedCutoff ? Math.ceil : Math.floor);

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
        if (rankedCutoff) setNow(Date.now());
        setTimeLeft(calculateTimeLeft());
        setProgress(calculateProgress());
        const { states, label } = calculateSplitsProgress();
        setSplitProgress(states);
        setCurrentSplitLabel(label);
      });
    };

    updateTime();

    const interval = setInterval(() => {
      if (rankedCutoff) setNow(Date.now());
      setTimeLeft(calculateTimeLeft());
      setProgress(calculateProgress());
      const { states, label } = calculateSplitsProgress();
      setSplitProgress(states);
      setCurrentSplitLabel(label);
    }, 1000);

    return () => clearInterval(interval);
  }, [startDate, endDate, splits, targetEndDate, rankedCutoff]);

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
    <div className="flex w-full flex-col items-center text-center">
      <p className="mb-6 text-sm text-[#9C978E]">{seasonName}</p>

      {rankedStatusMessage ? (
        <p className="mb-6 text-2xl text-[#F4EFE4]" role="status">{rankedStatusMessage}</p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-end justify-center">
            {(
              [
                { value: String(timeLeft.days), label: 'Days', gold: false },
                { value: String(timeLeft.hours).padStart(2, '0'), label: 'Hours', gold: false },
                { value: String(timeLeft.minutes).padStart(2, '0'), label: 'Minutes', gold: false },
                { value: String(timeLeft.seconds).padStart(2, '0'), label: 'Seconds', gold: true },
              ] as const
            ).map((unit, index) => (
              <div key={unit.label} className="flex items-end">
                {index > 0 ? (
                  <span aria-hidden className="font-display mb-7 px-2 text-4xl text-white/20 md:px-3 md:text-5xl">
                    /
                  </span>
                ) : null}
                <div className="flex min-w-[4.2rem] flex-col items-center gap-2 md:min-w-[5.5rem]">
                  <div
                    className={`font-display text-6xl leading-none tabular-nums sm:text-7xl md:text-[5.75rem] ${
                      unit.gold ? 'text-[#E0C17A]' : 'text-[#F4EFE4]'
                    }`}
                  >
                    {unit.value}
                  </div>
                  <div className="text-xs text-[#6E6A63]">{unit.label}</div>
                </div>
              </div>
            ))}
          </div>

          <p className="mb-10 text-sm text-[#9C978E]">
            {selectedSplitNumber && targetLabel !== 'season'
              ? `until ${targetLabel} ends`
              : 'until season ends'}
          </p>
        </>
      )}
      {rankedStatus && rankedStatus.phase !== 'ended' && (
        <p className="mb-4 text-sm text-[#9C978E]" role="status">
          {rankedStatus.masterPlusLocked ? 'Master+ rankings are locked.' : 'Master+ rankings lock 15 minutes early.'}
        </p>
      )}
      
      {/* Progress Card */}
      <div className="mx-auto mb-10 w-full max-w-[640px] border-t border-white/10 pt-8">
        <div className="flex justify-between items-start gap-4 mb-5">
          <div className="text-left">
            <span className="text-sm text-[#9C978E]">
              Season Progress
            </span>
            {currentSplitLabel && (
                <p className="mt-1 text-xs text-[#6E6A63]">
                Currently in {currentSplitLabel}
              </p>
            )}
          </div>
          <span className="shrink-0 text-2xl font-semibold tabular-nums text-[#E0C17A]">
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
                  timeZone,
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
                      className={`relative h-1 overflow-hidden ${
                        split.isUpcoming
                          ? 'bg-[rgba(255,255,255,0.04)] ring-1 ring-inset ring-[rgba(200,170,110,0.08)]'
                          : 'bg-[rgba(200,170,110,0.08)]'
                      }`}
                    >
                      {split.isComplete && (
                        <div className="absolute inset-0 bg-[#0BC6E3]" />
                      )}

                      {split.isCurrent && (
                        <>
                          <div
                            className="absolute inset-y-0 left-0 bg-[#E0C17A] transition-all duration-1000"
                            style={{ width: `${split.progressPercent}%` }}
                          />
                          <div
                            className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-[#F4EFE4] transition-all duration-1000"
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
                            ? 'bg-[#0BC6E3] border-[#12151C]'
                            : split.isCurrent
                              ? 'border-[#12151C] bg-[#E0C17A]'
                              : 'border-white/15 bg-[#1a1f28]'
                        }`}
                      />
                    )}

                    {/* End date under segment */}
                    <div className="mt-2 truncate text-right text-[10px] text-[#6E6A63]">{endLabel}</div>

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
                        className={`font-display block truncate text-sm transition-colors ${
                          selectedSplitNumber === split.splitNumber
                            ? 'text-[#E0C17A]'
                            : split.isCurrent
                              ? 'text-[#EDE8DC] group-hover:text-[#E0C17A]'
                              : split.isComplete
                                ? 'text-[#0BC6E3]/80 group-hover:text-[#0BC6E3]'
                                : 'text-[#6E6A63] group-hover:text-[#9C978E]'
                        }`}
                      >
                        {label}
                      </span>
                      <span
                        className={`mt-0.5 inline-flex items-center gap-1 text-[11px] ${
                          split.isComplete
                            ? 'text-[#0BC6E3]/70'
                            : split.isCurrent
                              ? 'text-[#E0C17A]'
                              : 'text-[#6E6A63]'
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
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E0C17A]" />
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
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6E6A63]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E0C17A]" />
                Tap a split to focus the countdown
              </span>
            </div>
          </>
        ) : (
          <div className="h-3 bg-[rgba(200,170,110,0.1)] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E0C17A] transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
      
      {/* Season Dates */}
      <div className="flex justify-center items-center gap-8">
        <div className="flex flex-col gap-2">
          <span className="text-xs text-[#6E6A63]">Started</span>
          <span className="text-sm text-[#9C978E]">
            {new Date(startDate).toLocaleDateString('en-US', { 
              timeZone,
              year: 'numeric', 
              month: 'long', 
              day: 'numeric'
            })}
          </span>
        </div>
        <div className="h-10 w-px bg-white/10"></div>
        <div className="flex flex-col gap-2">
          <span className="text-xs text-[#6E6A63]">Ends</span>
          <span className="text-sm text-[#9C978E]">
            {new Date(endDate).toLocaleDateString('en-US', { 
              timeZone,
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
