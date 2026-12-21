import type { ReactNode } from 'react';
import { EmptyState } from './feedback';
import styles from './data-display.module.css';

export type Observation = { date: string; lp: number };
const number = new Intl.NumberFormat('en-US');
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' });

export function Stat({ label, children, emphasis = false }: {
  label: string;
  children: ReactNode;
  emphasis?: boolean;
}) {
  return <div className={styles.stat} data-emphasis={emphasis}><dt>{label}</dt><dd>{children}</dd></div>;
}

export function Trend({ change }: { change: number }) {
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  return (
    <span className={styles.trend} data-direction={direction}>
      <span aria-hidden="true">{change > 0 ? '↑' : change < 0 ? '↓' : '↔'}</span>
      <span>{change === 0 ? 'No change' : signed.format(change) + ' LP'}</span>
    </span>
  );
}

export function HistoryFigure({ observations }: { observations: readonly Observation[] }) {
  const first = observations[0];
  const last = observations.at(-1);
  if (!first || !last) {
    return <EmptyState title="No cutoff readings" description="There are no readings in this sample period. Choose a different sample series." />;
  }

  const values = observations.map(({ lp }) => lp);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = Math.max(5, Math.ceil((max - min) / 15) * 5);
  const floor = Math.max(0, Math.floor(min / step) * step - step);
  const ceiling = Math.max(floor + step * 3, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: 4 }, (_, index) => Math.round(ceiling - index * (ceiling - floor) / 3));
  const points = observations.map(({ lp }, index) =>
    [index / Math.max(1, observations.length - 1) * 100, (ceiling - lp) / (ceiling - floor) * 100],
  );
  const dates = first === last ? [first.date] : [first.date, last.date];
  const summary = first === last
    ? `${first.date} · ${number.format(first.lp)} LP · 1 reading`
    : `${first.date} to ${last.date} · ${number.format(first.lp)} to ${number.format(last.lp)} LP · ${observations.length} readings`;

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption} aria-live="polite">
        <span className={styles.legend}>Cutoff LP</span>
        <span>{summary}</span>
        {first !== last && <Trend change={last.lp - first.lp} />}
      </figcaption>
      <div className={styles.chart} aria-hidden="true">
        <div className={styles.axis}>{ticks.map((tick) => <span key={tick}>{number.format(tick)}</span>)}</div>
        <div className={styles.plot}>
          {first === last ? (
            <span className={styles.point} style={{ insetBlockStart: points[0][1] + '%' }} />
          ) : (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
              <polyline points={points.map((point) => point.join(',')).join(' ')} vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </div>
        <div className={styles.dates} data-single={first === last}>
          {dates.map((date) => <span key={date}>{date}</span>)}
        </div>
      </div>
      <details className={styles.readings}>
        <summary>View data table</summary>
        <table>
          <caption>Cutoff LP by date</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Cutoff LP</th></tr></thead>
          <tbody>
            {observations.slice().reverse().map(({ date, lp }) =>
              <tr key={date}><th scope="row">{date}</th><td>{number.format(lp)}</td></tr>,
            )}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
