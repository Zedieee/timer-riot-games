import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';
import { describeRankedSeason, formatSeasonEndLabel } from '@/lib/seo/season-landing';
import { getSplitByNumber, getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-2-end',
  title: 'LoL Split 2 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 2. See the split deadline and ranked rewards guidance.',
  keywords: ['LoL Split 2 end', 'when does split 2 end', 'split 2 timer', 'League split 2 countdown'],
});

export default async function LolSplitTwoEndPage() {
  const season = await getSeasonData();
  const { startDate, endDate, seasonName, splits } = season;
  const { timeZone } = describeRankedSeason(season, new Date());
  const split = getSplitByNumber(splits, 2) || getActiveOrNextSplit(splits);
  const label = formatSplitLabel(split) || 'Split 2';
  const endLabel = formatSeasonEndLabel(split?.endDate ?? endDate, 'en-US', timeZone ?? 'UTC');

  return (
    <div className="min-h-screen bg-site-canvas flex flex-col">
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">LoL Split 2 end countdown</h1>
          <p className="text-site-muted max-w-xl text-sm md:text-base leading-relaxed">The cutoff for {label} is <strong className="text-site-text font-semibold">{endLabel}</strong>. The timer below is pre-set to Split 2 to show exactly how long you have to finish milestone rewards.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          timeZone={timeZone ?? "UTC"}
          seasonName={`${seasonName} ${label}`}
          splits={splits}
          defaultSplitNumber={split?.splitNumber || 2}
        />
        </div>

        <section className="mt-8 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-2">Navigate splits</h2>
          <p className="text-sm text-site-muted leading-relaxed">Need other timers? Check <Link href="/lol-split-1-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">Split 1</Link>, <Link href="/lol-split-3-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">Split 3</Link>, or the full <Link href="/lol-season-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">season end countdown</Link>.</p>
        </section>

      </main>
    </div>
  );
}
