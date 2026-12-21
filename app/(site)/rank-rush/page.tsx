import CompetitiveHero from '@/app/components/CompetitiveHero';
import layout from '@/app/design-system/legacy-layout.module.css';
import styles from '@/app/components/ReadingPage.module.css';
import { RANKED_2026_REWARDS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import RankedSeasonCountdown from '@/app/components/RankedSeasonCountdown';
import { describeRankedSeason } from '@/lib/seo/season-landing';
import SideRailAds from '@/app/components/SideRailAds';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/rank-rush',
  title: 'Rank Rush – Time Left to Climb Before the LoL Season Ends',
  description:
    'A shareable checklist for last-minute ranked climbs. Live timer, quick tips, and LP math to hit your goal before the League of Legends season ends.',
  keywords: ['rank rush', 'last minute climb', 'lol ranked rush', 'season end tips', 'ranked checklist'],
});

export default async function RankRushPage() {
  const season = await getSeasonData();
  const now = new Date();
  const description = describeRankedSeason(season, now);

  return (
    <main className={styles.page}>
      <SideRailAds />
      <CompetitiveHero
        size="landing"
        title="Rank Rush: time left to climb"
        summary={description.summary + ' Use the checklist to plan your final climb.'}
        action={{ href: '/tools/rank-calculator', label: 'Calculate your daily pace' }}
      >
        <RankedSeasonCountdown season={season} initialNow={now.getTime()} appearance="legacy" />
      </CompetitiveHero>
      <div className={layout.container + ' ' + styles.tips}>
        <section>
          <h2>Quick win goals</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li>{RANKED_2026_REWARDS.eligibility}</li>
            <li>Play comfort picks only; avoid new champs and off-roles this week.</li>
            <li>Stop queues after two straight losses to dodge tilt spirals.</li>
          </ul>
        </section>

        <section>
          <h2>LP math snapshot</h2>
          <p className="text-sm text-site-muted leading-relaxed">
            With +20 LP per win and −18 per loss, a 52% win rate averages 1.76 LP per game. At that pace,
            gaining 100 LP takes about 57 games.
          </p>
          <p className="text-sm text-site-muted leading-relaxed mt-3">
            Need region-specific timing? Check{' '}
            <Link
              href="/lol-season-end-na"
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              NA
            </Link>
            ,{' '}
            <Link
              href="/lol-season-end-euw"
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              EUW
            </Link>
            , or{' '}
            <Link
              href="/lol-season-end-lan"
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              LAN
            </Link>{' '}
            countdowns.
          </p>
        </section>

        <section>
          <h2>Share-worthy info</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li>
              <Link href="/embed/config">Configure the countdown</Link> for your website or OBS overlay.
            </li>
            <li>Post your progress with a screenshot of the countdown to rally teammates.</li>
            <li>Drop final-week patch notes or tier lists in chat so everyone aligns.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
