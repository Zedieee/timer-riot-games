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
  path: '/lol-split-3-end',
  title: 'LoL Split 3 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 3. Track the final split deadline before the season reset.',
  keywords: ['LoL Split 3 end', 'when does split 3 end', 'split 3 timer', 'League split 3 countdown'],
});

export default async function LolSplitThreeEndPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const split = getSplitByNumber(splits, 3) || getActiveOrNextSplit(splits);
  const label = formatSplitLabel(split) || 'Split 3';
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">LoL Split 3 end countdown</h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">{label} ends on <strong className="text-[#EDE8DC] font-semibold">{endLabel}</strong>. This is usually the last split before the season reset—use the timer to finish your climb.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={`${seasonName} ${label}`}
          splits={splits}
          defaultSplitNumber={split?.splitNumber || 3}
        />
        </div>

        <section className="mt-8 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">Finish strong</h2>
          <p className="text-sm text-[#9C978E] leading-relaxed">Check the <Link href="/rank-rush" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">Rank Rush</Link> guide for fast climb tips before the reset, or view the <Link href="/lol-season-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">full season end timer</Link>.</p>
        </section>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
