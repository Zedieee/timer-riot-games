import { CountdownDigits, CountdownProgress } from '../design-system/countdown';
import { ChoiceGroup } from '../design-system/controls';
import styles from './RankedCountdownCard.module.css';

export default function RankedCountdownCard({
  seasonName, timeLeft, targetLabel, deadline, startDate, timeZone, progress,
  rankedStatusMessage, masterNotice, selectedPeriod, splits, selectPeriod,
}: {
  seasonName: string;
  timeLeft: { days: number; hours: number; minutes: number; seconds: number };
  targetLabel: string;
  deadline: string;
  startDate: string;
  timeZone?: string;
  progress: number;
  rankedStatusMessage?: string | null;
  masterNotice?: string;
  selectedPeriod: number | 'season';
  splits: readonly { splitNumber: number }[];
  selectPeriod: (period: number | 'season') => void;
}) {
  const zone = timeZone ?? 'UTC';
  const date = (value: string) => new Date(value).toLocaleDateString('en-US', {
    timeZone: zone, month: 'short', day: 'numeric', year: 'numeric',
  });
  const cutoff = new Date(deadline).toLocaleTimeString('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
  });
  const complete = Object.values(timeLeft).every((value) => value === 0);
  const status = rankedStatusMessage ?? (complete
    ? selectedPeriod === 'season' ? 'Ranked season ended' : targetLabel + ' ended'
    : selectedPeriod === 'season' ? 'Until season ends' : 'Until ' + targetLabel + ' ends');

  return (
    <>
      <p className={styles.seasonName}>{seasonName}</p>
      <CountdownDigits className={styles.digits} units={[
        { label: 'Days', value: timeLeft.days },
        { label: 'Hours', value: timeLeft.hours },
        { label: 'Minutes', value: timeLeft.minutes },
        { label: 'Seconds', value: timeLeft.seconds },
      ]} />
      <p className={styles.status} role="status">{status}</p>
      {masterNotice && <p className={styles.note}>{masterNotice}</p>}
      <div className={styles.progress}>
        <CountdownProgress label="Season progress" value={Number(progress.toFixed(1))} />
      </div>
      {splits.length > 0 && (
        <ChoiceGroup label="Countdown period" value={selectedPeriod} onChange={selectPeriod} options={[
          { label: 'Full season', value: 'season' },
          ...splits.map(({ splitNumber }) => ({ label: 'Split ' + splitNumber, value: splitNumber })),
        ]} />
      )}
      <dl className={styles.dates}>
        <div><dt>Started</dt><dd><time dateTime={startDate}>{date(startDate)}</time></dd></div>
        <div><dt>{selectedPeriod === 'season' ? 'Season cutoff' : 'Split cutoff'}</dt>
          <dd><time dateTime={deadline}>{date(deadline)} · {cutoff}</time></dd>
        </div>
      </dl>
    </>
  );
}
