import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import RankedTransition from '@/app/components/RankedTransition';
import { getRanked2026Schedule, RANKED_2026_CALENDAR } from '@/lib/riot/ranked-calendar';
import SideRailAds from '@/app/components/SideRailAds';
import { buildSeasonEndMetadata } from '@/lib/seo/season-landing';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import CompetitiveHero from '@/app/components/CompetitiveHero';
import layout from '@/app/design-system/legacy-layout.module.css';
import styles from '@/app/components/RankedLanding.module.css';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildSeasonEndMetadata({
    path: '/lol-ranked-reset',
    title: 'When Does LoL Ranked Reset? 2027 Reset and Queue Reopening',
    description: 'Check the 2027 ranked reset and queue reopening announcements and the 2026 season cutoff for NA, LAN, and EUW.',
    keywords: [
      'when does LoL ranked reset',
      'LoL ranked reset timer',
      'League of Legends reset time',
      'LoL reset countdown',
      'ranked reset date',
      'lol ranked reset 2027',
    ],
  });
}

export default async function LolRankedResetPage() {
  const schedules = { NA: getRanked2026Schedule('NA'), LAN: getRanked2026Schedule('LAN'), EUW: getRanked2026Schedule('EUW') };

  const faqItems = [
    {
      question: 'When does LoL ranked reset?',
      answer: 'Rank resets mark the start of a new ranked year. The reset time for 2027 is listed above when available.',
    },
    {
      question: 'How does the yearly reset relate to splits?',
      answer: RANKED_YEAR_PROGRESS,
    },
    {
      question: 'When do ranked queues reopen?',
      answer: 'Riot announced a temporary queue closure between Ranked 2026 and Ranked Rush 2027. Check the reopening entry above for your server.',
    },
    {
      question: 'Where can I see TFT resets?',
      answer: 'Teamfight Tactics has its own cadence. Use the TFT set end countdown for the exact TFT reset time.',
    },
  ];

  return (
    <main className={styles.page}>
      <FaqJsonLd items={faqItems} />

      <SideRailAds />

      <CompetitiveHero size="landing" title="When does LoL ranked reset?"
        summary="Ranked queues are scheduled to close temporarily between Season 3 of 2026 and Ranked Rush 2027."
        action={{ href: RANKED_2026_CALENDAR.sources.patch, label: 'Riot’s patch notes' }}>
        <RankedTransition schedules={schedules} initialNow={new Date().getTime()} />
      </CompetitiveHero>

      <div className={layout.container + ' ' + styles.content}>
        <section className={styles.section}>
          <h2>Reset checklist</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Check your server’s season cutoff before planning your last games.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">{RANKED_2026_REWARDS.eligibility}</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Check the reset and queue reopening schedule for the new ranked year.</li>
          </ul>
          <Link href="/lol-season-end" className="mt-4 inline-flex underline underline-offset-4">View the ranked season countdown</Link>
        </section>

        <section className={styles.section}>
          <h2>FAQ</h2>
          <div className={styles.faq}>
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3>{item.question}</h3>
                <p>
                  {item.question === 'Where can I see TFT resets?' ? (
                    <>
                      Teamfight Tactics has its own cadence. Use the{' '}
                      <Link href="/tft-set-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">
                        TFT set end countdown
                      </Link>{' '}
                      for the exact TFT reset time.
                    </>
                  ) : (
                    item.answer
                  )}
                </p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}
