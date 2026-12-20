'use client';

import { useEffect, useId, useState } from 'react';
import {
  getRanked2026Schedule, getRanked2026Status, getRankedEventStatus,
  RANKED_REFERENCE_REGION, RANKED_REGIONS, type RankedRegion,
} from '@/lib/riot/ranked-calendar';
import { formatSeasonEndTime } from '@/lib/seo/season-landing';

function formatRemaining(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return `${days}d ${hours}h ${minutes}m ${seconds % 60}s`;
}

export default function RankedTransition({
  schedules, initialNow,
}: {
  schedules: Record<RankedRegion, ReturnType<typeof getRanked2026Schedule>>;
  initialNow: number;
}) {
  const [region, setRegion] = useState(RANKED_REFERENCE_REGION);
  const [now, setNow] = useState(initialNow);
  const id = useId();
  useEffect(() => {
    const update = () => setNow(Date.now());
    const firstTick = setTimeout(update, 0);
    const interval = setInterval(update, 1000);
    return () => {
      clearTimeout(firstTick);
      clearInterval(interval);
    };
  }, []);

  const schedule = schedules[region];
  const { phase, masterPlusLocked } = getRanked2026Status(schedule, now);
  const reopening = getRankedEventStatus(schedule.queuesReopenAt, now);
  const reset = getRankedEventStatus(schedule.rankResetAt, now);
  const closureText = phase === 'ended' ? 'Ranked 2026 has ended.'
    : phase === 'closing' ? 'Ranked 2026 is closing.'
      : 'Ranked 2026 end is scheduled.';

  return (
    <section className="rounded-xl border border-site-contrast/10 bg-site-surface p-6">
      <label htmlFor={id}>Ranked server</label>{' '}
      <select id={id} value={region} className="rounded bg-site-canvas px-2 py-1"
        onChange={(event) => setRegion(event.target.value as RankedRegion)}>
        {RANKED_REGIONS.map((option) => <option key={option}>{option}</option>)}
      </select>
      <dl className="mt-4 space-y-4 text-sm">
        <div>
          <dt className="font-semibold text-site-text">Ranked 2026 season end</dt>
          <dd>
            <time dateTime={schedule.rankedEndsAt.toISOString()}>
              {formatSeasonEndTime(schedule.rankedEndsAt.toISOString(), schedule.timeZone)}
            </time>
            <p role="status">{closureText} {masterPlusLocked ? 'Master+ rankings are locked.' : 'Master+ rankings lock 15 minutes early.'}</p>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-site-text">2027 rank reset</dt>
          <dd>{reset.phase === 'pending' ? 'Waiting for Riot to confirm the reset time.'
            : <time dateTime={schedule.rankResetAt!}>{formatSeasonEndTime(schedule.rankResetAt!, schedule.timeZone)}</time>}</dd>
        </div>
        <div>
          <dt className="font-semibold text-site-text">2027 ranked queues reopen</dt>
          <dd>
            {reopening.phase === 'pending' ? 'Waiting for Riot to confirm the reopening time.'
              : <time dateTime={schedule.queuesReopenAt!}>{formatSeasonEndTime(schedule.queuesReopenAt!, schedule.timeZone)}</time>}
            {reopening.phase === 'scheduled' && <p>Queues reopen in {formatRemaining(reopening.secondsLeft)}</p>}
            {reopening.phase === 'reached' && <p role="status">The announced reopening time has arrived.</p>}
          </dd>
        </div>
      </dl>
    </section>
  );
}
