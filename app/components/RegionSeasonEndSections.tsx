import Link from 'next/link';
import type { SeasonData } from '@/app/api/lib/getSeasonData';
import { RANKED_2026_REWARDS } from '@/lib/riot/ranked-rewards';
import type { RankedRegion } from '@/lib/riot/ranked-calendar';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import { buildRegionFaqItems, describeRankedSeason } from '@/lib/seo/season-landing';
import CompetitiveHero from './CompetitiveHero';
import RankedSeasonCountdown from './RankedSeasonCountdown';
import SideRailAds from './SideRailAds';
import layout from '../design-system/legacy-layout.module.css';
import styles from './RankedLanding.module.css';

const regions = {
  NA: { label: 'North America (NA)', locale: 'en-US', others: ['EUW', 'LAN'] },
  LAN: { label: 'Latin America North (LAN)', locale: 'en-US', others: ['NA', 'EUW'] },
  EUW: { label: 'Europe West (EUW)', locale: 'en-GB', others: ['NA', 'LAN'] },
} as const;

export default function RegionSeasonEndSections({ region, season, now }: {
  region: RankedRegion;
  season: SeasonData;
  now: number;
}) {
  const { label, locale, others } = regions[region];
  const description = describeRankedSeason(season, new Date(now), region, locale);
  const faqItems = buildRegionFaqItems({ region, season: description });

  return (
    <main className={styles.page}>
      <FaqJsonLd items={faqItems} />
      <SideRailAds />
      <CompetitiveHero size="landing" title={`When does the LoL season end in ${region}?`}
        summary={description.summary} action={{ href: '/lol-season-end', label: 'Compare server deadlines' }}>
        <RankedSeasonCountdown season={season} fixedRegion={region} initialNow={now} appearance="legacy" />
      </CompetitiveHero>

      <div className={layout.container + ' ' + styles.content}>
        <section>
          <h2>Quick answers</h2>
          <dl className={styles.facts}>
            <div><dt>{label} cutoff date</dt><dd>{description.endLabel}</dd></div>
            <div><dt>Local cutoff</dt><dd>{description.cutoffLabel}</dd></div>
            <div><dt>Ranked season</dt><dd>{season.seasonName}</dd></div>
          </dl>
        </section>

        <div className={styles.columns}>
          <section className={styles.section}>
            <h2>{label} cutoff</h2>
            <p className="mb-3">The season cutoff for {label} is <strong>{description.cutoffLabel}</strong>.</p>
            <p>Need the global overview? See the <Link href="/lol-season-end">main season end countdown</Link> or the{' '}
              <Link href="/lol-ranked-reset">ranked reset and queue reopening</Link>.</p>
          </section>
          <section className={styles.section}>
            <h2>Before the timer hits zero</h2>
            <ul className="space-y-3">
              <li>{RANKED_2026_REWARDS.eligibility}</li>
              <li>Finish split milestones before the active split ends.</li>
              <li>Use the <Link href="/rank-rush">Rank Rush checklist</Link> for a last-week climb plan.</li>
            </ul>
          </section>
        </div>

        <section className={styles.section}>
          <h2>FAQ</h2>
          <div className={styles.faq}>
            {faqItems.map(({ question, answer }) => (
              <div key={question}><h3>{question}</h3><p>{answer}</p></div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2>Other regions</h2>
          <p>Switch to <Link href={`/lol-season-end-${others[0].toLowerCase()}`}>{others[0]}</Link> or{' '}
            <Link href={`/lol-season-end-${others[1].toLowerCase()}`}>{others[1]}</Link>. For all regions, use the{' '}
            <Link href="/lol-season-end">regional countdown selector</Link>.</p>
        </section>
      </div>
    </main>
  );
}
