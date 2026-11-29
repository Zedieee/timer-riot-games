import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';
import { getSplitByNumber, getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-1-end',
  title: 'LoL Split 1 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 1 with the exact date, reset expectations, and rewards checklist.',
  keywords: ['LoL Split 1 end', 'when does split 1 end', 'split 1 timer', 'League split 1 countdown'],
});

export default async function LolSplitOneEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const split = getSplitByNumber(splits, 1) || getActiveOrNextSplit(splits);
  const label = formatSplitLabel(split) || 'Split 1';
  const endLabel = split
    ? new Date(split.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">LoL Split 1 end countdown</h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">{label} ends on <strong className="text-[#EDE8DC] font-semibold">{endLabel}</strong>. The timer below is pre-set to Split 1 so you can plan milestone rewards and rank pushes.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={`${seasonName} ${label}`}
          splits={splits}
          defaultSplitNumber={split?.splitNumber || 1}
        />
        </div>

        <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Need other splits?</h2>
          <p className="text-sm text-[#9C978E] leading-relaxed">Jump to <Link href="/lol-split-2-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Split 2</Link> or <Link href="/lol-split-3-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Split 3</Link>, or see the <Link href="/lol-ranked-reset" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">full ranked reset timer</Link>.</p>
        </section>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
