'use client';

import { useRef, useState } from 'react';
import { Button, ChoiceGroup } from '../../design-system/controls';
import { Alert, Badge, EmptyState, Panel, Skeleton } from '../../design-system/feedback';
import layout from '../../design-system/legacy-layout.module.css';
import styles from './specimen.module.css';

const examples = [
  { value: 'ready', label: 'Available' },
  { value: 'loading', label: 'Loading' },
  { value: 'empty', label: 'Empty' },
] as const;
type Example = (typeof examples)[number]['value'];

const announcements: Record<Example, string> = {
  ready: 'Three sample cutoff readings are available.',
  loading: 'Loading cutoff history.',
  empty: 'No cutoff readings in this period.',
};

const readings = [
  { date: 'Dec 19', lp: '1,245' },
  { date: 'Dec 18', lp: '1,238' },
  { date: 'Dec 17', lp: '1,220' },
];

export default function FeedbackPreview() {
  const [example, setExample] = useState<Example>('ready');
  const [announcement, setAnnouncement] = useState('');
  const title = useRef<HTMLHeadingElement>(null);

  function show(next: Example) {
    setExample(next);
    setAnnouncement(announcements[next]);
  }

  return (
    <div className={layout.grid + ' ' + styles.dashboard}>
      <section aria-labelledby="feedback-history-title" className={styles.history}>
        <Panel>
          <div className={styles.panelHeader}>
            <div>
              <h2 id="feedback-history-title" ref={title} tabIndex={-1}>Cutoff history</h2>
              <ul className={styles.badges} aria-label="Leaderboard">
                <li><Badge tone="game">League of Legends</Badge></li>
                <li><Badge>NA</Badge></li>
                <li><Badge>Challenger</Badge></li>
              </ul>
            </div>
            <ChoiceGroup label="Preview state" hideLabel options={examples} value={example} onChange={show} />
          </div>

          <p role="status" className="sr-only">{announcement}</p>
          <div className={styles.historyBody} aria-busy={example === 'loading'}>
            {example === 'loading' ? (
              <div className={styles.readings} aria-hidden="true">
                <p><Badge tone="info">Loading cutoff history</Badge></p>
                {readings.map(({ date }) => (
                  <div className={styles.row} key={date}>
                    <Skeleton className={styles.datePlaceholder} />
                    <Skeleton className={styles.lpPlaceholder} />
                  </div>
                ))}
              </div>
            ) : example === 'empty' ? (
              <EmptyState title="No readings this week"
                description="This sample server has no Challenger readings in the selected period."
                action={<Button appearance="secondary" onClick={() => {
                  title.current?.focus();
                  show('ready');
                }}>Show sample history</Button>} />
            ) : (
              <div className={styles.readings}>
                <p><Badge tone="success">Updated 2 minutes ago</Badge></p>
                <dl>
                  {readings.map(({ date, lp }) => (
                    <div className={styles.row} key={date}>
                      <dt>{date}</dt>
                      <dd>{lp} <small>LP</small></dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </Panel>
      </section>

      <section aria-labelledby="feedback-alerts-title" className={styles.alerts}>
        <Panel>
          <h2 id="feedback-alerts-title">Alerts</h2>
          <div className={styles.alertList}>
            <Alert title="Cutoff estimates">Promotion also depends on Riot’s ranked requirements.</Alert>
            <Alert tone="success" title="Ranked goal reached">Your sample player reached 1,200 LP.</Alert>
            <Alert tone="warning" title="Delayed update">Showing the latest available reading.</Alert>
            <Alert tone="error" title="History unavailable">Try again later to load recent cutoff readings.</Alert>
          </div>
        </Panel>
      </section>
    </div>
  );
}
