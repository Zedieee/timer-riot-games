import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import { getSeasonData } from '../api/lib/getSeasonData';
import Link from 'next/link';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'LoL Season End NA – North America Countdown',
  description: 'North America-specific League of Legends season end countdown with the exact reset time, split selector, and rewards checklist.',
  alternates: { canonical: 'https://endofseasontracker.com/lol-season-end-na' },
};

export default async function LolSeasonEndNaPage() {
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
        <section className="mb-6 text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">LoL season end countdown (NA)</h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">North America servers usually end the season late at night Pacific Time. The timer below shows the exact cutoff: <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`${seasonName} – NA`} splits={splits} />

        <section className="mt-8 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">Looking for other regions?</h2>
          <p className="text-sm text-[#A09B8C] leading-relaxed">Switch to <Link href="/lol-season-end-euw" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">EUW</Link> or <Link href="/lol-season-end-lan" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">LAN</Link>. For a global overview, use the <Link href="/lol-season-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">main countdown</Link>.</p>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
