import { RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';
import { describeRankedSeason, formatSeasonEndLabel } from '@/lib/seo/season-landing';
import { getActiveOrNextSplit, formatSplitLabel } from '@/lib/splits';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-end',
  title: 'LoL Split End Countdown – Ranked Split Timer',
  description: 'Live countdown for the current League of Legends ranked split end date. Switch between splits and see when each split ends.',
  keywords: [
    'LoL split end',
    'when does LoL split end',
    'LoL split timer',
    'League split countdown',
    'LoL split reset time',
  ],
});

export default async function LolSplitEndPage() {
  const season = await getSeasonData();
  const { startDate, endDate, seasonName, splits } = season;
  const { timeZone } = describeRankedSeason(season, new Date());
  const targetSplit = getActiveOrNextSplit(splits);
  const targetLabel = formatSplitLabel(targetSplit) || 'Current split';
  const endLabel = formatSeasonEndLabel(targetSplit?.endDate ?? endDate, 'en-US', timeZone ?? 'UTC');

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">LoL split end countdown</h1>
          <p className="text-site-muted max-w-xl text-sm md:text-base leading-relaxed">The active or next League of Legends ranked split ({targetLabel}) ends on <strong className="text-site-text font-semibold">{endLabel}</strong>. The timer below is pre-focused on that split, but you can tap any split name to switch.</p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          timeZone={timeZone ?? "UTC"}
          seasonName={`${seasonName} ${targetLabel}`}
          splits={splits}
          defaultSplitNumber={targetSplit?.splitNumber}
        />
        </div>

        <section className="mt-8 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-2">Split reminders</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Check the seasonal ranked win objective in the League client before the split ends.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">{RANKED_YEAR_PROGRESS}</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Need per-split timers? Check <Link href="/lol-split-1-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">Split 1</Link>, <Link href="/lol-split-2-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">Split 2</Link>, and <Link href="/lol-split-3-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">Split 3</Link>.</li>
          </ul>
        </section>

      </main>
    </div>
  );
}
