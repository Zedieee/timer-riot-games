import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import TftJsonLd from '../components/TftJsonLd';
import { getTftSeasonData } from '../api/lib/getTftSeasonData';
import Link from 'next/link';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'TFT Set End Countdown – When Does the Current TFT Set End?',
  description: 'Live TFT set end countdown showing the exact time left before the next Teamfight Tactics set begins. Updated with official Riot support dates.',
  keywords: ['when does tft set end', 'tft set end countdown', 'tft new set date', 'tft next set timer'],
  alternates: {
    canonical: 'https://endofseasontracker.com/tft-set-end',
  },
  openGraph: {
    title: 'TFT Set End Countdown – Exact Timer',
    description: 'Track the current Teamfight Tactics set end date with a live countdown and FAQ.',
    url: 'https://endofseasontracker.com/tft-set-end',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TFT Set End Countdown – Exact Timer',
    description: 'Live countdown for the current Teamfight Tactics set end date.',
  },
};

export default async function TftSetEndPage() {
  const { startDate, endDate, seasonName } = await getTftSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
      <Navigation />
      <TftJsonLd seasonName={seasonName} startDate={startDate} endDate={endDate} />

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">When does the current TFT set end?</h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">The current Teamfight Tactics set ({seasonName}) is scheduled to end on <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. The timer below shows exactly how long you have to finish your ranked climb.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`TFT ${seasonName}`} />

        <section className="mt-8 bg-[#111318] border border-[rgba(200,170,110,0.18)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">Why this matters</h2>
          <ul className="space-y-3 text-sm text-[#A09B8C]">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Rank rewards lock in when the set ends—secure your tier before the reset.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Balance changes and a new mechanic usually arrive with the next set launch.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Use the timer in your stream overlays or guides—check the <Link href="/embed/config" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">embed configurator</Link>.</li>
          </ul>
        </section>

        <section className="mt-10 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
          <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Will the next set start immediately?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">TFT sets usually swap within a couple of days after the end date while the patch rolls out globally. Expect a brief downtime and then placements for the new set.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Do ranks reset for every set?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">Yes. Each set applies a soft reset to your rank and requires new placement matches. Your previous MMR influences your starting point.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F0E6D2] mb-2">Where can I see League timers?</h3>
              <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">For Summoner&apos;s Rift, use the <Link href="/lol-season-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">LoL season end countdown</Link> or the <Link href="/lol-ranked-reset" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">ranked reset timer</Link>.</p>
            </div>
          </div>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
