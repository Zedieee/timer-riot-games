import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'When Does LoL Season End? Live Countdown (2026)',
  description: 'Exact League of Legends ranked season end countdown with split selector, reset timing, and reward FAQs. Updated automatically for every region.',
  keywords: [
    'when does LoL season end',
    'LoL season end countdown',
    'League of Legends ranked reset',
    'LoL season end date',
    'LoL split end timer',
  ],
  alternates: {
    canonical: 'https://endofseasontracker.com/lol-season-end',
  },
  openGraph: {
    title: 'LoL Season End Countdown – Exact Reset Timer',
    description: 'Live timer for the League of Legends ranked season end date with split and region details.',
    url: 'https://endofseasontracker.com/lol-season-end',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoL Season End Countdown – Exact Reset Timer',
    description: 'Track the League of Legends ranked season end date with a live countdown and FAQ.',
  },
};

export default async function LolSeasonEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const split = getActiveOrNextSplit(splits);
  const splitLabel = formatSplitLabel(split);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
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
            The current League of Legends ranked season ends on <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. Use the live countdown and split selector to track the exact reset time and lock in your rewards before the season closes.
          </p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} splits={splits} />

        <section className="mt-8 bg-[#111318] border border-[rgba(200,170,110,0.18)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">Quick answers</h2>
          <ul className="grid md:grid-cols-3 gap-4 text-sm text-[#A09B8C]">
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Full season ends: {endLabel}</li>
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Current split: {splitLabel || 'Season-wide countdown'}</li>
            <li className="bg-[#0D0F14] border border-[rgba(200,170,110,0.1)] rounded-lg p-4">Start date: {new Date(startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</li>
          </ul>
        </section>

        <div className="mt-12 grid md:grid-cols-2 gap-8">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">What happens at season end?</h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">Ranks soft reset for the next season, and preseason begins with balance updates. End-of-season rewards are granted based on your highest rank with Honor Level 2 or higher.</p>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">If you want split-specific timers, visit the <Link href="/lol-split-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">split end countdown</Link> or jump straight to <Link href="/lol-ranked-reset" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">ranked reset timing</Link>.</p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Rewards to lock in</h2>
            <ul className="space-y-3 text-[#A09B8C] text-[0.95rem]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Victorious skin and ranked border for Gold+ in each queue.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Split milestone rewards that reset every split—claim them before the timer hits zero.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Placement seeding for next season based on your final MMR.</li>
            </ul>
          </section>
        </div>

        <section className="mt-12 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Do all regions end at the same time?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">Riot synchronizes the global season end date, but the clock hits zero at different local times. Use the countdown above for your timezone and check our regional pages for NA, EUW, and LAN variations.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Can I still earn rewards if I decayed?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">Rewards are based on the highest rank you reached during the season. If you fell from Platinum to Gold, you still receive Platinum rewards as long as you keep Honor Level 2+.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Where can I track other countdowns?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">For split-specific timers, visit <Link href="/lol-split-1-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">Split 1</Link>, <Link href="/lol-split-2-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">Split 2</Link>, or <Link href="/lol-split-3-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">Split 3</Link>. For Teamfight Tactics, see the <Link href="/tft-set-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">TFT set end countdown</Link>.</p>
            </div>
          </div>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
