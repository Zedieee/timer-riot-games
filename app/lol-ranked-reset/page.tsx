import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import RankedTransition from '../components/RankedTransition';
import { getRanked2026Schedule, RANKED_2026_CALENDAR } from '@/lib/riot/ranked-calendar';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { buildSeasonEndMetadata } from '@/lib/seo/season-landing';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';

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
    <div className="min-h-screen bg-site-canvas flex flex-col">
      <FaqJsonLd items={faqItems} />
      <Navigation />

      <div className="hidden xl:block">
        <div className="fixed left-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2056946334" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>
      <div className="hidden xl:block">
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2152315107" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-8 py-16 flex-1" role="main">
        <div className="mb-16 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"><section className="text-left">
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">When does LoL ranked reset?</h1>
          <p className="text-site-muted max-w-xl text-sm md:text-base leading-relaxed">Ranked queues are scheduled to close temporarily between Season 3 of 2026 and Ranked Rush 2027.</p>
          <p className="mt-3 text-sm"><Link href={RANKED_2026_CALENDAR.sources.patch} className="underline">Riot’s patch notes</Link></p>
        </section>

        <RankedTransition schedules={schedules} initialNow={new Date().getTime()} />
        </div>

        <section className="mt-8 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-2">Reset checklist</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Check your server’s season cutoff before planning your last games.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">{RANKED_2026_REWARDS.eligibility}</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Check the reset and queue reopening schedule for the new ranked year.</li>
          </ul>
        </section>

        <section className="mt-10 bg-site-surface border border-site-contrast/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-site-text mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3 className="text-base font-semibold text-site-text mb-2">{item.question}</h3>
                <p className="text-site-muted text-[0.95rem] leading-relaxed">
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

      </main>
    </div>
  );
}
