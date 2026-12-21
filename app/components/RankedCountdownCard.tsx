import { useRef, type ReactNode } from 'react';
import { CountdownDigits, CountdownProgress } from '../design-system/countdown';
import { ChoiceGroup } from '../design-system/controls';
import { useSplitMotion } from '../design-system/use-split-motion';
import styles from './RankedCountdownCard.module.css';

const brackets = [{ value: 'ranked', label: 'Ranked' }, { value: 'master', label: 'Master+' }] as const;

export default function RankedCountdownCard({
  seasonName, timeLeft, deadline, timeZone, progress, rankedStatusMessage, selectedPeriod, splits, selectPeriod,
  bracket, selectBracket, regionCode, regionControl,
}: {
  seasonName: string;
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  deadline: string;
  timeZone?: string;
  progress: number;
  rankedStatusMessage?: string | null;
  bracket: 'ranked' | 'master';
  selectBracket?: (bracket: 'ranked' | 'master') => void;
  regionCode?: string;
  regionControl?: ReactNode;
  selectedPeriod: number | 'season';
  splits: readonly { splitNumber: number }[];
  selectPeriod: (period: number | 'season') => void;
}) {
  const zone = timeZone ?? 'UTC';
  const date = (value: string) => new Date(value).toLocaleDateString('en-US', {
    timeZone: zone, month: 'short', day: 'numeric', year: 'numeric',
  });
  // Node and Chrome can spell London's winter offset as GMT or GMT+0.
  const cutoff = new Date(deadline).toLocaleTimeString('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'shortOffset',
  }).replace(/GMT[+-]0{1,2}(?::00)?$/, 'GMT');
  const digits = useRef<HTMLDivElement>(null);
  useSplitMotion(true, selectedPeriod, digits);
  const complete = Object.values(timeLeft).every((value) => value === 0);
  const subject = selectedPeriod === 'season' ? 'Ranked' : 'Split ' + selectedPeriod;
  const status = rankedStatusMessage ?? subject + (selectBracket && bracket === 'master' ? ' Master+' : '')
    + (complete ? ' closed' : ' closes in');

  return (
    <>
      <div className={styles.heading}>
        <p className={styles.status} role="status">
          <span className={styles.signal} data-complete={complete} aria-hidden="true" />{status}
        </p>
        {regionCode && <span className={styles.regionCode} title={seasonName}>{regionCode}</span>}
      </div>
      <CountdownDigits ref={digits} className={styles.digits} units={[
        { label: 'Days', value: timeLeft.days },
        { label: 'Hours', value: timeLeft.hours },
        { label: 'Minutes', value: timeLeft.minutes },
        { label: 'Seconds', value: timeLeft.seconds },
      ]} />
      <div className={styles.progress}>
        <CountdownProgress label={selectedPeriod === 'season' ? 'Season progress' : 'Split ' + selectedPeriod + ' progress'}
          value={Math.min(progress < 100 ? 99.9 : 100, Number(progress.toFixed(1)))} />
      </div>
      {(regionControl || selectBracket) && (
        <div className={styles.filters}>
          {regionControl}
          {selectBracket && <ChoiceGroup label="Ranked bracket" options={brackets} value={bracket} onChange={selectBracket} />}
        </div>
      )}
      {splits.length > 0 && (
        <ChoiceGroup label="Countdown period" value={selectedPeriod} onChange={selectPeriod} options={[
          { label: 'Full season', value: 'season' },
          ...splits.map(({ splitNumber }) => ({ label: 'Split ' + splitNumber, value: splitNumber })),
        ]} />
      )}
      <p className={styles.date}><time dateTime={deadline}>{date(deadline)} · {cutoff}</time></p>
    </>
  );
}
