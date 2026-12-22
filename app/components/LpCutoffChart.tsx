'use client';

import { useMemo, useState } from 'react';
import { ChoiceGroup } from '../design-system/controls';
import { EmptyState } from '../design-system/feedback';
import styles from './CutoffTracker.module.css';

import TradingPlot from './TradingPlot';
import type { Reading } from '@/lib/cutoff/chart';
const day = 86_400_000;
const ranges = [7, 14, 30].map(value => ({ value, label: value + 'd' }));
const pageSize = 12;
const timestamp = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');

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
        <div key={[range,rows.length,rows.at(-1)?.[0]].join('-')}><TradingPlot rows={rows} days={range} /><ReadingsTable rows={rows} /></div>
      ) : <EmptyState title="No readings in this period" description="Select a longer range to view earlier captures." />}
    </section>
  );
}
