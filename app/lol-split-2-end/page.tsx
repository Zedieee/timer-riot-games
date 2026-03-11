import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getSplitByNumber, getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'LoL Split 2 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 2. See the exact end date, milestone reset, and ranked reset timing.',
  keywords: ['LoL Split 2 end', 'when does split 2 end', 'split 2 timer', 'League split 2 countdown'],
  alternates: {
    canonical: 'https://endofseasontracker.com/lol-split-2-end',
  },
};

export default async function LolSplitTwoEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const split = getSplitByNumber(splits, 2) || getActiveOrNextSplit(splits);
  const label = formatSplitLabel(split) || 'Split 2';
  const endLabel = split
    ? new Date(split.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">LoL Split 2 end countdown</h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">{label} ends on <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. The timer below is pre-set to Split 2 to show exactly how long you have to finish milestone rewards.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={`${seasonName} ${label}`}
          splits={splits}
          defaultSplitNumber={split?.splitNumber || 2}
        />

        <section className="mt-8 bg-[#111318] border border-[rgba(200,170,110,0.18)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">Navigate splits</h2>
          <p className="text-sm text-[#A09B8C] leading-relaxed">Need other timers? Check <Link href="/lol-split-1-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">Split 1</Link>, <Link href="/lol-split-3-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">Split 3</Link>, or the full <Link href="/lol-season-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">season end countdown</Link>.</p>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
