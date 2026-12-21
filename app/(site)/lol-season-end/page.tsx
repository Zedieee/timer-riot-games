import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import RankedSeasonCountdown from '@/app/components/RankedSeasonCountdown';
import SideRailAds from '@/app/components/SideRailAds';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';
import {
  buildRankedLandingMetadata,
  describeRankedSeason,
  formatSeasonEndLabel,
} from '@/lib/seo/season-landing';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import CompetitiveHero from '@/app/components/CompetitiveHero';
import layout from '@/app/design-system/legacy-layout.module.css';
import styles from '@/app/components/RankedLanding.module.css';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildRankedLandingMetadata({
    path: '/lol-season-end',
    season: describeRankedSeason(await getSeasonData(), new Date()),
    keywords: [
      'when does LoL season end',
      'LoL season end countdown',
      'League of Legends ranked reset',
      'LoL season end date',
      'LoL split end timer',
    ],
  });
}

export default async function LolSeasonEndPage() {
  const season = await getSeasonData();
  const { startDate, seasonName, splits } = season;
  const description = describeRankedSeason(season, new Date());
  const startLabel = formatSeasonEndLabel(startDate);
  const split = getActiveOrNextSplit(splits);
  const splitLabel = formatSplitLabel(split);

  const faqItems = [
    {
      question: `When does the LoL ${seasonName} ranked season end?`,
      answer: description.summary,
    },
    {
      question: 'Do all regions end at the same time?',
      answer:
        'For Ranked 2026, Riot announced the cutoff in each server’s local time. NA, EUW and LAN reach the cutoff at different times.',
    },
    {
      question: 'Can I still earn rewards if I decayed?',
      answer: `Yes, if you meet the reward requirements. ${RANKED_2026_REWARDS.chromas} ${RANKED_2026_REWARDS.annualPeak}`,
    },
    {
      question: 'Where can I track split and TFT resets?',
      answer:
        'Use the split selector on the timer, or visit the split end countdown and TFT set end pages for dedicated timers.',
    },
  ];

  return (
    <main className={styles.page}>
      <FaqJsonLd items={faqItems} />

      <SideRailAds />

      <CompetitiveHero size="landing" title="When does the LoL ranked season end?"
        summary={description.summary} action={{ href: '/lol-ranked-reset', label: 'Check reset and queue reopening' }}>
        <RankedSeasonCountdown season={season} initialNow={new Date().getTime()} appearance="legacy" />
      </CompetitiveHero>

      <div className={layout.container + ' ' + styles.content}>
        <section>
          <h2>Quick answers</h2>
          <dl className={styles.facts}>
            <div><dt>Season cutoff</dt><dd>{description.endLabel}</dd></div>
            <div><dt>{description.phase === 'ended' ? 'Last split' : 'Current or next split'}</dt><dd>{splitLabel || 'Season-wide countdown'}</dd></div>
            <div><dt>Start date</dt><dd>{startLabel}</dd></div>
          </dl>
        </section>

        <div className={styles.columns}>
          <section className={styles.section}>
            <h2>What happens at season end?</h2>
            <p className="text-site-muted text-[0.95rem] leading-relaxed mb-3">{RANKED_YEAR_PROGRESS}</p>
            <p className="text-site-muted text-[0.95rem] leading-relaxed mb-3">{RANKED_2026_REWARDS.eligibility}</p>
            <p className="text-site-muted text-[0.95rem] leading-relaxed">For split-specific timers, visit the <Link href="/lol-split-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">split end countdown</Link> or jump straight to <Link href="/lol-ranked-reset" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">ranked reset timing</Link>.</p>
          </section>

          <section className={styles.section}>
            <h2>Regional countdowns</h2>
            <p className="text-site-muted text-[0.95rem] leading-relaxed mb-3">
              Choose NA, EUW or LAN to see the season cutoff on that server.
            </p>
            <ul className="space-y-2 text-sm">
              <li><Link href="/lol-season-end-na" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">NA season end countdown</Link></li>
              <li><Link href="/lol-season-end-euw" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">EUW season end countdown</Link></li>
              <li><Link href="/lol-season-end-lan" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">LAN season end countdown</Link></li>
            </ul>
          </section>
        </div>

        <section className={styles.section}>
          <h2>FAQ</h2>
          <div className={styles.faq}>
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
