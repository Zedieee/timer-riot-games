import Link from 'next/link';
import type { SeasonData } from '@/app/api/lib/getSeasonData';
import { RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import { getRegionalSeason, RANKED_REFERENCE_REGION } from '@/lib/riot/ranked-calendar';
import { formatSeasonEndLabel } from '@/lib/seo/season-landing';
import { formatSplitLabel, getActiveOrNextSplit, getSplitByNumber } from '@/lib/splits';
import CompetitiveHero from './CompetitiveHero';
import CountdownTimer from './CountdownTimer';
import SideRailAds from './SideRailAds';
import layout from '../design-system/legacy-layout.module.css';
import styles from './RankedLanding.module.css';
import card from './RankedCountdownCard.module.css';

type SplitNumber = 1 | 2 | 3;

const guidance = {
  1: 'Use the first split to plan milestone rewards and rank pushes.',
  2: 'Finish your milestone rewards before the second split ends.',
  3: 'This split marks the final cutoff of the ranked year.',
};

function SplitLinks({ splitNumber }: { splitNumber?: SplitNumber }) {
  switch (splitNumber) {
    case 1:
      return (
        <>
          <h2>Need other splits?</h2>
          <p>Jump to <Link href="/lol-split-2-end">Split 2</Link> or <Link href="/lol-split-3-end">Split 3</Link>,
            or see the <Link href="/lol-ranked-reset">full ranked reset timer</Link>.</p>
        </>
      );
    case 2:
      return (
        <>
          <h2>Navigate splits</h2>
          <p>Need other timers? Check <Link href="/lol-split-1-end">Split 1</Link>,{' '}
            <Link href="/lol-split-3-end">Split 3</Link>, or the full <Link href="/lol-season-end">season end countdown</Link>.</p>
        </>
      );
    case 3:
      return (
        <>
          <h2>Finish strong</h2>
          <p>Check the <Link href="/rank-rush">Rank Rush</Link> guide for fast climb tips before the cutoff,
            or view the <Link href="/lol-season-end">full season end timer</Link>.</p>
        </>
      );
    default:
      return (
        <>
          <h2>Split reminders</h2>
          <ul className="space-y-3">
            <li>Check the seasonal ranked win objective in the League client before the split ends.</li>
            <li>{RANKED_YEAR_PROGRESS}</li>
            <li>Need per-split timers? Check <Link href="/lol-split-1-end">Split 1</Link>,{' '}
              <Link href="/lol-split-2-end">Split 2</Link>, and <Link href="/lol-split-3-end">Split 3</Link>.</li>
          </ul>
        </>
      );
  }
}

export default function SplitLanding({ season, splitNumber, now }: {
  season: SeasonData;
  splitNumber?: SplitNumber;
  now: number;
}) {
  const regional = getRegionalSeason(season, RANKED_REFERENCE_REGION);
  const { splits } = regional.season;
  const target = splitNumber ? getSplitByNumber(splits, splitNumber) : getActiveOrNextSplit(splits, new Date(now));
  const zone = regional.cutoff ? regional.timeZone : 'UTC';
  const date = (value: string) => formatSeasonEndLabel(value, 'en-US', zone);
  const subject = splitNumber ? `Split ${splitNumber}` : 'split';
  const ended = target && now >= Date.parse(target.endDate);
  const detail = splitNumber && !ended ? guidance[splitNumber] : 'Select a split to compare ranked deadlines.';
  const summary = target
    ? `${formatSplitLabel(target)} ${ended ? 'ended' : 'ends'} on ${date(target.endDate)}. ${detail}`
    : `The ${splitNumber ? subject : 'ranked split'} deadline is unavailable. The timer shows the full season.`;

  return (
    <main className={styles.page}>
      <SideRailAds />
      <CompetitiveHero size="landing" title={`LoL ${subject} end countdown`} summary={summary}
        action={ended && splitNumber && Date.parse(season.endDate) > now
          ? { href: '/lol-split-end', label: 'See the current split' }
          : { href: '/lol-season-end', label: 'Check your server’s season end' }}>
        <section className={card.card} aria-label="Ranked split countdown">
          <CountdownTimer {...regional.season} appearance="legacy" defaultSplitNumber={target?.splitNumber}
            initialNow={now} timeZone={zone} rankedCutoff={regional.cutoff}
            regionCode={regional.cutoff ? RANKED_REFERENCE_REGION : 'UTC'} />
        </section>
      </CompetitiveHero>
      <div className={layout.container + ' ' + styles.content}>
        {splits?.length ? (
          <section>
            <h2>Ranked split calendar</h2>
            <dl className={styles.facts}>
              {splits.map((split) => (
                <div key={split.splitNumber}>
                  <dt>Split {split.splitNumber}{split.splitName && ` · ${split.splitName}`}</dt>
                  <dd><time dateTime={split.startDate}>{date(split.startDate)}</time> –{' '}
                    <time dateTime={split.endDate}>{date(split.endDate)}</time></dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        <section className={styles.section}>
          <SplitLinks splitNumber={splitNumber} />
        </section>
      </div>
    </main>
  );
}
