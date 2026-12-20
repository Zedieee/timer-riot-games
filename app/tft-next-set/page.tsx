import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import TftJsonLd from '../components/TftJsonLd';
import { getTftSeasonData } from '../api/lib/getTftSeasonData';
import { pageMetadata } from '@/lib/seo/site';
import Link from 'next/link';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/tft-next-set',
  title: 'TFT Next Set Countdown – Time Until the New Set',
  description: 'See when the next Teamfight Tactics set arrives. Live countdown to the current set end date and expectations for the next launch window.',
  keywords: ['tft next set', 'when is the next tft set', 'tft next set countdown', 'tft set timer'],
});

export default async function TftNextSetPage() {
  const { startDate, endDate, endDateEstimated, seasonName, setName, setNumber } = await getTftSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-site-canvas flex flex-col">
      <Navigation />
      <TftJsonLd seasonName={setName} startDate={startDate} />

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">TFT next set countdown</h1>
          <p className="text-site-muted max-w-3xl mx-auto text-sm md:text-base leading-relaxed">The next TFT set is expected shortly after the current set {endDateEstimated ? 'is estimated to end on' : 'ends on'} <strong className="text-site-text font-semibold">{endLabel}</strong>. Rollout timing varies by region.</p>
          <p className="text-site-accent mt-2 text-xs md:text-sm">Current set: Set {setNumber} - {seasonName}</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`Next TFT Set`} />
        </div>

        <section className="mt-8 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-2">What to expect</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">A soft reset and new placements when the set swaps.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">A new mechanic plus trait and champion roster changes.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Patch rollout timing can vary by region; check the timer and official patch notes.</li>
          </ul>
        </section>

        <section className="mt-10 bg-site-surface border border-site-contrast/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-site-text mb-4 tracking-tight">Helpful links</h2>
          <p className="text-sm text-site-muted leading-relaxed">Compare with the <Link href="/tft-set-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">current set end countdown</Link> or swap to Summoner&apos;s Rift timers like the <Link href="/lol-season-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">LoL season end</Link> and <Link href="/lol-ranked-reset" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">ranked reset</Link>.</p>
        </section>

        <p className="text-center text-[11px] text-site-dim mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
