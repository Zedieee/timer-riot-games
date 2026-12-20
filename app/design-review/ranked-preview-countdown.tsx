'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CountdownDigits, CountdownProgress } from '../design-system/countdown';
import { countdownState } from '../design-system/countdown-state';
import { ChoiceGroup } from '../design-system/controls';
import {
  getPreviewStart, isRegionalClose, rankedPreviewTarget, rankedSplits,
  type PreviewClock, type RankedBracket, type RankedPeriod,
} from './ranked-preview-clock';
import type { Region } from './variants';
import { useSplitMotion } from '../design-system/use-split-motion';
import styles from './prototype.module.css';

const brackets = [{ value: 'ranked', label: 'Ranked' }, { value: 'master', label: 'Master+' }] as const;
const periods = [
  { value: 'season' as const, label: 'Full season' },
  ...rankedSplits.map(({ number }) => ({ value: number, label: 'Split ' + number })),
];

export function RankedPreviewCountdown({ region, initialRegion, clock, serverControl, splitMotion }: {
  region: Region;
  initialRegion: Region;
  clock: PreviewClock;
  serverControl: ReactNode;
  splitMotion: boolean;
}) {
  const [period, setPeriod] = useState<RankedPeriod>(clock.startsWith('split-') ? Number(clock.at(-1)) : 'season');
  const [bracket, setBracket] = useState<RankedBracket>(clock === 'master' ? 'master' : 'ranked');
  const [now, setNow] = useState(() => getPreviewStart(clock, initialRegion));
  const digits = useRef<HTMLDivElement>(null);
  useSplitMotion(splitMotion, period, digits);

  useEffect(() => {
    const start = getPreviewStart(clock, initialRegion);
    const anchor = performance.now();
    const interval = window.setInterval(() => setNow(start + performance.now() - anchor), 1000);
    return () => window.clearInterval(interval);
  }, [clock, initialRegion]);

  const target = useMemo(() => rankedPreviewTarget(region, period, bracket), [region, period, bracket]);
  const formatted = useMemo(() => {
    const date = new Intl.DateTimeFormat('en-US', {
      timeZone: target.timeZone, month: 'short', day: 'numeric', year: 'numeric',
    }).format(target.end);
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: target.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
    }).format(target.end);
    return date + ' · ' + time;
  }, [target]);

  const state = countdownState(target.start, target.end, now);
  const complete = state.phase === 'complete';
  const master = isRegionalClose(period) && bracket === 'master';
  const subject = period === 'season' ? (master ? 'Master+ ranked' : 'Ranked') : ('Split ' + period + (master ? ' Master+' : ''));
  const heading = subject + (complete ? ' closed' : ' closes in');

  return (
    <section className={styles.timer} aria-labelledby="countdown-title">
      <div className={styles.timerHeading}>
        <div><span className={styles.signal} data-complete={complete} aria-hidden="true" />
          <span id="countdown-title" role="status">{heading}</span>
        </div>
        <span className={styles.regionCode}>{region}</span>
      </div>
      <CountdownDigits ref={digits} units={state.units} className={styles.digits} />
      <div className={styles.rankedProgress}>
        <CountdownProgress label={period === 'season' ? 'Season progress' : 'Split ' + period + ' progress'} value={state.progress} />
      </div>
      <div className={styles.timerControls}>
        {serverControl}
        {isRegionalClose(period) && <ChoiceGroup label="Ranked bracket" options={brackets} value={bracket} onChange={setBracket} />}
      </div>
      <div className={styles.periodPicker}>
        <ChoiceGroup label="Countdown period" options={periods} value={period} onChange={setPeriod} />
      </div>
      <p className={styles.timerDate}><time dateTime={new Date(target.end).toISOString()}>{formatted}</time></p>
    </section>
  );
}
