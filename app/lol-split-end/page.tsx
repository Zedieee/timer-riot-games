import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'LoL Split End Countdown – Ranked Split Timer',
  description: 'Live countdown for the current League of Legends ranked split end date. Switch between splits and see when each mini-reset happens.',
  keywords: [
    'LoL split end',
    'when does LoL split end',
    'LoL split timer',
    'League split countdown',
    'LoL split reset time',
  ],
  alternates: {
    canonical: 'https://endofseasontracker.com/lol-split-end',
  },
  openGraph: {
    title: 'LoL Split End Countdown – Ranked Split Timer',
    description: 'Track the current League of Legends ranked split end date with a live countdown and split selector.',
    url: 'https://endofseasontracker.com/lol-split-end',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoL Split End Countdown – Ranked Split Timer',
    description: 'Live countdown for the current League of Legends ranked split end date.',
  },
};

export default async function LolSplitEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const targetSplit = getActiveOrNextSplit(splits);
  const targetLabel = formatSplitLabel(targetSplit) || 'Current split';
  const endLabel = targetSplit
    ? new Date(targetSplit.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-[#090B10] flex flex-col">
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">LoL split end countdown</h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">The active or next League of Legends ranked split ({targetLabel}) ends on <strong className="text-[#EDE8DC] font-semibold">{endLabel}</strong>. The timer below is pre-focused on that split, but you can tap any split name to switch.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={`${seasonName} ${targetLabel}`}
          splits={splits}
          defaultSplitNumber={targetSplit?.splitNumber}
        />
        </div>

        <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Split reminders</h2>
          <ul className="space-y-3 text-sm text-[#9C978E]">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Split rewards reset each split—claim them before this timer hits zero.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Your rank carries between splits, but preseason and the full season reset will soft reset your MMR.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Need per-split timers? Check <Link href="/lol-split-1-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Split 1</Link>, <Link href="/lol-split-2-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Split 2</Link>, and <Link href="/lol-split-3-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Split 3</Link>.</li>
          </ul>
        </section>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
