import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Rank Rush – Time Left to Climb Before the LoL Reset',
  description: 'A shareable checklist for last-minute ranked climbs. Live timer, quick tips, and LP math to hit your goal before the League of Legends reset.',
  keywords: ['rank rush', 'last minute climb', 'lol ranked rush', 'season end tips', 'ranked checklist'],
  alternates: {
    canonical: 'https://endofseasontracker.com/rank-rush',
  },
};

export default async function RankRushPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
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
        <section className="mb-8 text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">Rank Rush: time left to climb</h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">The ranked season ends on <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. Share this page with your team to track the live countdown and follow a simple checklist before the reset.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`${seasonName} Rank Rush`} splits={splits} />

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#F0E6D2] mb-3 tracking-tight">Quick win goals</h2>
            <ul className="space-y-3 text-sm text-[#A09B8C]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Lock Gold in both Solo/Duo and Flex for double rewards.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Play comfort picks only; avoid new champs and off-roles this week.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Stop queues after two straight losses to dodge tilt spirals.</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#F0E6D2] mb-3 tracking-tight">LP math snapshot</h2>
            <p className="text-sm text-[#A09B8C] leading-relaxed">Most accounts gain ~20 LP per win and lose ~18 LP per loss. Gaining one division (~100 LP) with a 52% win rate usually needs about 12-14 games. Plan your sessions with a clear target.</p>
            <p className="text-sm text-[#A09B8C] leading-relaxed mt-3">Need region-specific timing? Check <Link href="/lol-season-end-na" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">NA</Link>, <Link href="/lol-season-end-euw" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">EUW</Link>, or <Link href="/lol-season-end-lan" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">LAN</Link> countdowns.</p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[#F0E6D2] mb-3 tracking-tight">Share-worthy info</h2>
            <ul className="space-y-3 text-sm text-[#A09B8C]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Add this timer to Discord or stream overlays (embed link on Tools).</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Post your progress with a screenshot of the countdown to rally teammates.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Drop final-week patch notes or tier lists in chat so everyone aligns.</li>
            </ul>
          </section>
        </div>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
