'use client';

import { useId, useMemo, useState, type PointerEvent } from 'react';
import { ChoiceGroup } from '../design-system/controls';
import { EmptyState } from '../design-system/feedback';
import styles from './CutoffTracker.module.css';

// Keep 30 days of half-hourly observations compact across the server/client boundary.
type Reading = [timestamp: number, cutoff: number, target: number | null];
const day = 86_400_000;
const ranges = [7, 14, 30].map(value => ({ value, label: value + 'd' }));
const pageSize = 12;
const timestamp = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
const date = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

function geometry(rows: Reading[]) {
  const first = rows[0][0];
  const last = rows[rows.length - 1][0];
  const values = rows.map(row => row[1]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = Math.max(1, Math.ceil((max - min) / 3));
  const bottom = Math.floor((max + min) / 2) - 2 * step;
  const ticks = Array.from({ length: 5 }, (_, i) => bottom + (4 - i) * step);
  const positions = rows.map(([time, lp]) => ({
    x: first === last ? 50 : (time - first) * 100 / (last - first),
    y: (ticks[0] - lp) * 100 / (4 * step),
  }));
  const segments: { historical: boolean; from: number; to: number }[] = [];
  rows.forEach((row, index) => {
    const historical = row[2] === null;
    const segment = segments.at(-1);
    if (segment && segment.historical === historical) segment.to = index;
    else segments.push({ historical, from: index, to: index });
  });
  const lines = segments.map(segment => ({
    ...segment,
    points: positions.slice(segment.from, segment.to + 1).map(({ x, y }) => x.toFixed(3) + ',' + y.toFixed(3)).join(' '),
  }));
  return { positions, ticks, min, max, first, last, lines };
}

function Plot({ rows }: { rows: Reading[] }) {
  const id = useId();
  const { positions, ticks, min, max, first, last, lines } = useMemo(() => geometry(rows), [rows]);
  const [index, setIndex] = useState(rows.length - 1);
  const reading = rows[index];
  const point = positions[index];
  const historical = reading[2] === null;
  const caption = timestamp(reading[0]) + ' UTC · ' + reading[1] + ' LP' + (historical ? ' · Historical' : '');
  const span = last - first;
  function inspect(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' && !event.buttons) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const time = first + span * (event.clientX - rect.left) / rect.width;
    let low = 0;
    let high = rows.length - 1;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (rows[mid][0] < time) low = mid + 1;
      else high = mid;
    }
    setIndex(low > 0 && time - rows[low - 1][0] < rows[low][0] - time ? low - 1 : low);
  }

  return (
    <figure>
      <figcaption className={styles.caption}>
        <span>{caption}</span><span>Low {min} LP · High {max} LP</span>
      </figcaption>
      <div className={styles.graph}>
        <div className={styles.axis} aria-hidden="true">{ticks.map(tick => <span key={tick}>{tick}</span>)}</div>
        <div className={styles.plot} onPointerMove={inspect} onPointerDown={inspect}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
            aria-label={`Cutoff LP from ${timestamp(first)} to ${timestamp(last)} UTC. ${rows.length} readings, low ${min}, high ${max}.`}>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--color-game)" stopOpacity=".26" />
                <stop offset="100%" stopColor="var(--color-game)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {lines.map(({ from, to, historical, points }) => {
              const color = historical ? 'var(--color-text-muted)' : 'var(--color-game)';
              if (from === to) return <path key={from} d={`M${points}h0`} stroke={color} strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
              return (
                <g key={from}>
                  {!historical && <polygon points={positions[from].x + ',100 ' + points + ' ' + positions[to].x + ',100'} fill={`url(#${id})`} />}
                  <polyline fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={historical ? '5 4' : undefined}
                    strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" points={points} />
                </g>
              );
            })}
          </svg>
          <span aria-hidden="true" className={styles.marker} style={{ left: point.x + '%', top: point.y + '%' }} />
          {rows.length > 1 && (
            <input className={styles.scrub} type="range" min={0} max={rows.length - 1}
              aria-label="Inspect cutoff reading" aria-valuetext={caption} value={index}
              onChange={e => setIndex(e.currentTarget.valueAsNumber)} />
          )}
        </div>
        <div className={styles.dates} aria-hidden="true">
          {(span === 0 ? [0] : span < 4 * day ? [0, 1] : [0, 0.25, 0.5, 0.75, 1]).map(fraction => {
            const ms = first + span * fraction;
            return <span key={fraction}>{span < day ? timestamp(ms).slice(11) : date.format(ms)}</span>;
          })}
        </div>
      </div>
      {rows.length === 1 ? <p>One reading available. The trend appears after the next capture.</p> :
        <p>Drag across the chart or use the arrow keys to inspect readings.</p>}
      {lines.some(s => s.historical) && <p>Dashed lines or isolated points show historical readings recorded under earlier calculations.</p>}
    </figure>
  );
}

function ReadingsTable({ rows }: { rows: Reading[] }) {
  const [page, setPage] = useState(0);
  const end = rows.length - page * pageSize;
  const pages = Math.ceil(rows.length / pageSize);
  return (
    <details className={styles.table}>
      <summary>View data table</summary>
      <table>
        <caption>Cutoff and target in LP, newest first. Historical readings have no target.</caption>
        <thead><tr><th scope="col">Date (UTC)</th><th scope="col">Cutoff</th><th scope="col">Target</th></tr></thead>
        <tbody>
          {rows.slice(Math.max(0, end - pageSize), end).reverse().map(([ms, lp, target], i) => (
            <tr key={end - i}><th scope="row">{timestamp(ms)}</th><td>{lp}</td><td>{target ?? '—'}</td></tr>
          ))}
        </tbody>
      </table>
      {pages > 1 && <div className={styles.paging}>
        <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Newer</button>
        <span aria-live="polite">{page + 1} / {pages}</span>
        <button type="button" disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>Older</button>
      </div>}
    </details>
  );
}

export default function LpCutoffChart({ readings, title, now }: {
  readings: Reading[];
  title: string;
  now: number;
}) {
  const [range, setRange] = useState(30);
  const rows = useMemo(() => range === 30 ? readings : readings.filter(([ms]) => ms >= now - range * day), [readings, range, now]);
  return (
    <section className={styles.history} aria-labelledby="cutoff-history">
      <div className={styles.historyHead}>
        <div><h2 id="cutoff-history">Cutoff history</h2><p>{title} · last {range} days</p></div>
        <ChoiceGroup label="History range" hideLabel value={range} options={ranges} onChange={setRange} />
      </div>
      {rows.length ? (
        <div key={range}><Plot rows={rows} /><ReadingsTable rows={rows} /></div>
      ) : <EmptyState title="No readings in this period" description="Select a longer range to view earlier captures." />}
    </section>
  );
}
