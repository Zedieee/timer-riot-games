import type { ReactNode } from 'react';
import Link from 'next/link';
import type { TftSeasonData } from '@/app/api/lib/getTftSeasonData';
import { formatSeasonEndLabel } from '@/lib/seo/season-landing';
import { Badge } from '../design-system/feedback';
import layout from '../design-system/legacy-layout.module.css';
import CompetitiveHero from './CompetitiveHero';
import SideRailAds from './SideRailAds';
import TftCountdown from './TftCountdown';
import TftJsonLd from './TftJsonLd';
import card from './RankedCountdownCard.module.css';
import landing from './RankedLanding.module.css';
import styles from './TftLanding.module.css';

const pages = [
  { href: '/tft', label: 'Set timer', title: 'TFT Set End Date Timer',
    action: { href: '/tft-lp-cutoff/na/challenger', label: 'View TFT Challenger LP cutoff' } },
  { href: '/tft-set-end', label: 'Set end', title: 'When does the current TFT set end?',
    action: { href: '/tft-next-set', label: 'Explore the next set' } },
  { href: '/tft-next-set', label: 'Next set', title: 'TFT next set countdown',
    action: { href: '/tft-set-end', label: 'Check the current set deadline' } },
] as const;

type TftPath = typeof pages[number]['href'];
const setArtwork: Partial<Record<number, string>> = {
  19: '/tft-prismatic-tour.webp',
};
const pacificDate = (value: string) => formatSeasonEndLabel(value, 'en-US', 'America/Los_Angeles');

function describeSet(path: TftPath, set: TftSeasonData, now: number) {
  const { setName, setNumber, endDate, endDateEstimated } = set;
  const date = pacificDate(endDate);
  if (now >= Date.parse(endDate)) {
    return `The ${endDateEstimated ? 'estimated' : 'scheduled'} end date for Set ${setNumber} has passed. Check the patch notes for your server’s rollout.`;
  }
  const timing = endDateEstimated ? 'is estimated to end' : 'is scheduled to end';
  if (path === '/tft-next-set') {
    return `Set ${setNumber} ${timing} on ${date}. The timer tracks that deadline. The next set’s launch time varies by region.`;
  }
  if (path === '/tft-set-end') {
    return `Set ${setNumber}, ${setName}, ${timing} on ${date}. Check the official patch notes for rollout timing on your server.`;
  }
  return 'Track the current Teamfight Tactics ranked set and plan your climb before the reset. Rollout timing varies by region.';
}

export default function TftLanding({ path, set, now, children }: {
  path: TftPath;
  set: TftSeasonData;
  now: number;
  children: ReactNode;
}) {
  const { title, action } = pages.find(page => page.href === path)!;
  const { startDate, endDate, setNumber, setName, endDateEstimated } = set;
  return (
    <main className={landing.page + ' ' + styles.tft}>
      <TftJsonLd seasonName={setName} startDate={startDate} />
      <SideRailAds />
      <CompetitiveHero game="tft" size="landing" title={title} summary={describeSet(path, set, now)} action={action}
        setArtwork={setArtwork[setNumber]}>
        <section aria-label="TFT set countdown" className={card.card}>
          <div className={styles.identity}>
            <Badge tone="game">Set {setNumber}</Badge>
            <span>{setName}</span>
          </div>
          <TftCountdown start={Date.parse(startDate)} end={Date.parse(endDate)}
            initialNow={now} estimated={endDateEstimated} />
          <dl className={styles.dates}>
            <div>
              <dt>Set start</dt>
              <dd><time dateTime={startDate}>{pacificDate(startDate)}</time></dd>
            </div>
            <div>
              <dt>{endDateEstimated ? 'Estimated end' : 'Scheduled end'}</dt>
              <dd><time dateTime={endDate}>{pacificDate(endDate)}</time></dd>
            </div>
          </dl>
          <p className={styles.zone}>Dates in Pacific time</p>
        </section>
      </CompetitiveHero>
      <nav className={styles.navigation} aria-label="TFT set schedule">
        {pages.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={href === path ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      <div className={layout.container + ' ' + landing.content}>{children}</div>
    </main>
  );
}
