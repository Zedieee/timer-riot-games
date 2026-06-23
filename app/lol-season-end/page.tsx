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
    path: '/lol-season-end',
    title: `When Does LoL Season End? Live Countdown (${year}) – ${endLabel}`,
    description: `Exact League of Legends ranked season end countdown to ${endLabel}. Split selector, ranked reset timing, regional timers (NA, EUW, LAN), and reward FAQs.`,
    keywords: [
      'when does LoL season end',
      'LoL season end countdown',
      'League of Legends ranked reset',
      'LoL season end date',
      'LoL split end timer',
      `lol season ${year} end`,
    ],
    ogTitle: 'LoL Season End Countdown – Exact Reset Timer',
  });
}

export default async function LolSeasonEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate);
  const startLabel = formatSeasonEndLabel(startDate);
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const split = getActiveOrNextSplit(splits);
  const splitLabel = formatSplitLabel(split);

  const faqItems = [
    {
      question: `When does the LoL ${seasonName} ranked season end?`,
      answer: `The current League of Legends ranked season (${seasonName}) is scheduled to end on ${endLabel}. Use the live countdown above for the exact time remaining.`,
    },
    {
      question: 'Do all regions end at the same time?',
      answer:
        'Riot uses one global season end date. The countdown hits zero at different local times on NA, EUW, LAN, and other servers. Use our regional pages for NA, EUW, and LAN.',
    },
    {
      question: 'Can I still earn rewards if I decayed?',
      answer:
        'Rewards are based on your highest rank during the season. If you fell from Platinum to Gold, you still receive Platinum rewards as long as you keep Honor Level 2+.',
    },
    {
      question: 'Where can I track split and TFT resets?',
      answer:
        'Use the split selector on the timer, or visit the split end countdown and TFT set end pages for dedicated timers.',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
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
        <section className="mb-6 text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">
            When does the LoL ranked season end?
          </h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">
            The current League of Legends ranked season ends on{' '}
            <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. Use the live
            countdown and split selector to track the exact reset time and lock in your rewards
            before the season closes.
          </p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} splits={splits} />

        <section className="mt-8 bg-[#111318] border border-[rgba(200,170,110,0.18)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">Quick answers</h2>
          <ul className="grid md:grid-cols-3 gap-4 text-sm text-[#A09B8C]">
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Full season ends: {endLabel}</li>
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Current split: {splitLabel || 'Season-wide countdown'}</li>
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Start date: {startLabel}</li>
          </ul>
        </section>

        <div className="mt-12 grid md:grid-cols-2 gap-8">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">What happens at season end?</h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">Ranks soft reset for the next season, and preseason begins with balance updates. End-of-season rewards are granted based on your highest rank with Honor Level 2 or higher.</p>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">For split-specific timers, visit the <Link href="/lol-split-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">split end countdown</Link> or jump straight to <Link href="/lol-ranked-reset" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">ranked reset timing</Link>.</p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Regional countdowns</h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">
              The global end date is the same, but local reset times differ by server region.
            </p>
            <ul className="space-y-2 text-sm">
              <li><Link href="/lol-season-end-na" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">NA season end countdown</Link></li>
              <li><Link href="/lol-season-end-euw" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">EUW season end countdown</Link></li>
              <li><Link href="/lol-season-end-lan" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">LAN season end countdown</Link></li>
            </ul>
          </section>
        </div>

        <section className="mt-12 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            {faqItems.map((item) => (
              <div key={item.question}>
                <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">{item.question}</h3>
                <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
