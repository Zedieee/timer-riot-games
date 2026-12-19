import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import RankedSeasonCountdown from '../components/RankedSeasonCountdown';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';
import {
  buildRankedLandingMetadata,
  describeRankedSeason,
  formatSeasonEndLabel,
} from '@/lib/seo/season-landing';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">
            When does the LoL ranked season end?
          </h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">
            {description.summary}
          </p>
        </section>

        <RankedSeasonCountdown season={season} initialNow={new Date().getTime()} />
        </div>

        <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Quick answers</h2>
          <ul className="grid md:grid-cols-3 gap-4 text-sm text-[#9C978E]">
            <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">Season cutoff: {description.endLabel}</li>
            <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">{description.phase === 'ended' ? 'Last split' : 'Current or next split'}: {splitLabel || 'Season-wide countdown'}</li>
            <li className="bg-[#090B10] border border-white/10 rounded-lg p-4">Start date: {startLabel}</li>
          </ul>
        </section>

        <div className="mt-12 grid md:grid-cols-2 gap-8">
          <section className="bg-[#12151C] border border-white/10 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">What happens at season end?</h2>
            <p className="text-[#9C978E] text-[0.95rem] leading-relaxed mb-3">{RANKED_YEAR_PROGRESS}</p>
            <p className="text-[#9C978E] text-[0.95rem] leading-relaxed mb-3">{RANKED_2026_REWARDS.eligibility}</p>
            <p className="text-[#9C978E] text-[0.95rem] leading-relaxed">For split-specific timers, visit the <Link href="/lol-split-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">split end countdown</Link> or jump straight to <Link href="/lol-ranked-reset" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">ranked reset timing</Link>.</p>
          </section>

          <section className="bg-[#12151C] border border-white/10 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">Regional countdowns</h2>
            <p className="text-[#9C978E] text-[0.95rem] leading-relaxed mb-3">
              Choose NA, EUW or LAN to see the season cutoff on that server.
            </p>
            <ul className="space-y-2 text-sm">
              <li><Link href="/lol-season-end-na" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">NA season end countdown</Link></li>
              <li><Link href="/lol-season-end-euw" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">EUW season end countdown</Link></li>
              <li><Link href="/lol-season-end-lan" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">LAN season end countdown</Link></li>
            </ul>
          </section>
        </div>

        <section className="mt-12 bg-[#12151C] border border-white/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3 className="text-base font-semibold text-[#EDE8DC] mb-2">{item.question}</h3>
                <p className="text-[#9C978E] text-[0.95rem] leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
