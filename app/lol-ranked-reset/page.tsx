import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';
import {
  buildSeasonEndMetadata,
  formatSeasonEndLabel,
  getSeasonYear,
} from '@/lib/seo/season-landing';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { endDate } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate);
  const year = getSeasonYear(endDate);

  return buildSeasonEndMetadata({
    path: '/lol-ranked-reset',
    title: `When Does LoL Ranked Reset? Live Timer (${year}) – ${endLabel}`,
    description: `Live League of Legends ranked reset countdown to ${endLabel}. See exactly when the ladder resets at season end, plus split-specific timers and FAQ.`,
    keywords: [
      'when does LoL ranked reset',
      'LoL ranked reset timer',
      'League of Legends reset time',
      'LoL reset countdown',
      'ranked reset date',
      `lol ranked reset ${year}`,
    ],
    ogTitle: 'LoL Ranked Reset Timer – Exact Countdown',
  });
}

export default async function LolRankedResetPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const resetLabel = formatSeasonEndLabel(endDate);
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const split = getActiveOrNextSplit(splits);
  const splitLabel = formatSplitLabel(split);

  const faqItems = [
    {
      question: 'When does LoL ranked reset?',
      answer: `The ranked ladder resets when the season ends on ${resetLabel}. Use the live timer above to plan your last climb before placement matches begin.`,
    },
    {
      question: 'Are split resets the same as the season reset?',
      answer: `No. Splits reset your milestone track but keep most of your rank. The full season reset happens on ${resetLabel} and includes placement matches for the next season.`,
    },
    {
      question: 'What is the current split?',
      answer: `The active or next split is ${splitLabel || 'the main season countdown'}. Tap the split names in the progress bar to switch the countdown to a specific split.`,
    },
    {
      question: 'Where can I see TFT resets?',
      answer: 'Teamfight Tactics has its own cadence. Use the TFT set end countdown for the exact TFT reset time.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090B10] flex flex-col">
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">When does LoL ranked reset?</h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">The ranked ladder resets when the season ends on <strong className="text-[#EDE8DC] font-semibold">{resetLabel}</strong>. Use the live timer below to plan your last climb and check split-specific reset timings.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} splits={splits} />
        </div>

        <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Reset checklist</h2>
          <ul className="space-y-3 text-sm text-[#9C978E]">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Complete split milestones before the timer hits zero.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Aim for Gold+ in Solo/Duo or Flex to secure Victorious rewards.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Expect a soft reset and new placement games when the next season starts.</li>
          </ul>
        </section>

        <section className="mt-10 bg-[#12151C] border border-white/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3 className="text-base font-semibold text-[#EDE8DC] mb-2">{item.question}</h3>
                <p className="text-[#9C978E] text-[0.95rem] leading-relaxed">
                  {item.question === 'Where can I see TFT resets?' ? (
                    <>
                      Teamfight Tactics has its own cadence. Use the{' '}
                      <Link href="/tft-set-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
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

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
