import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/rank-rush',
  title: 'Rank Rush – Time Left to Climb Before the LoL Reset',
  description: 'A shareable checklist for last-minute ranked climbs. Live timer, quick tips, and LP math to hit your goal before the League of Legends reset.',
  keywords: ['rank rush', 'last minute climb', 'lol ranked rush', 'season end tips', 'ranked checklist'],
});

export default async function RankRushPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">Rank Rush: time left to climb</h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">The ranked season ends on <strong className="text-[#EDE8DC] font-semibold">{endLabel}</strong>. Share this page with your team to track the live countdown and follow a simple checklist before the reset.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`${seasonName} Rank Rush`} splits={splits} />
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <section className="bg-[#12151C] border border-white/10 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#EDE8DC] mb-3 tracking-tight">Quick win goals</h2>
            <ul className="space-y-3 text-sm text-[#9C978E]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Lock Gold in both Solo/Duo and Flex for double rewards.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Play comfort picks only; avoid new champs and off-roles this week.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Stop queues after two straight losses to dodge tilt spirals.</li>
            </ul>
          </section>

          <section className="bg-[#12151C] border border-white/10 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#EDE8DC] mb-3 tracking-tight">LP math snapshot</h2>
            <p className="text-sm text-[#9C978E] leading-relaxed">Most accounts gain ~20 LP per win and lose ~18 LP per loss. Gaining one division (~100 LP) with a 52% win rate usually needs about 12-14 games. Plan your sessions with a clear target.</p>
            <p className="text-sm text-[#9C978E] leading-relaxed mt-3">Need region-specific timing? Check <Link href="/lol-season-end-na" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">NA</Link>, <Link href="/lol-season-end-euw" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">EUW</Link>, or <Link href="/lol-season-end-lan" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">LAN</Link> countdowns.</p>
          </section>

          <section className="bg-[#12151C] border border-white/10 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#EDE8DC] mb-3 tracking-tight">Share-worthy info</h2>
            <ul className="space-y-3 text-sm text-[#9C978E]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Add this timer to Discord or stream overlays (embed link on Tools).</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Post your progress with a screenshot of the countdown to rally teammates.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Drop final-week patch notes or tier lists in chat so everyone aligns.</li>
            </ul>
          </section>
        </div>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
