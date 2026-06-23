import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import RegionSeasonEndSections from '../components/RegionSeasonEndSections';
import { getSeasonData } from '../api/lib/getSeasonData';
import {
  buildRegionFaqItems,
  buildSeasonEndMetadata,
  formatSeasonEndLabel,
  formatSeasonEndTime,
  getSeasonYear,
} from '@/lib/seo/season-landing';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { endDate } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate);
  const year = getSeasonYear(endDate);

  return buildSeasonEndMetadata({
    path: '/lol-season-end-na',
    title: `When Does LoL Season End in NA? Live Countdown (${year}) – ${endLabel}`,
    description: `North America LoL season end countdown to ${endLabel}. Exact NA ranked reset time in Pacific Time, split selector, and reward checklist.`,
    keywords: [
      'lol season end na',
      'when does lol season end na',
      'league of legends season end north america',
      'lol ranked reset na',
      'na season end countdown',
    ],
    ogTitle: `LoL Season End NA – Live Countdown (${year})`,
  });
}

export default async function LolSeasonEndNaPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate);
  const localTimeLabel = formatSeasonEndTime(endDate, 'America/Los_Angeles');
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const faqItems = buildRegionFaqItems({
    region: 'na',
    endLabel,
    localTimeLabel,
    seasonName,
  });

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#F0E6D2] tracking-tight mb-3">
            When does the LoL season end in NA?
          </h1>
          <p className="text-[#A09B8C] max-w-3xl mx-auto text-sm md:text-base leading-relaxed">
            North America servers share the global season end date of{' '}
            <strong className="text-[#F0E6D2] font-semibold">{endLabel}</strong>. The countdown
            below shows the exact NA cutoff in Pacific Time ({localTimeLabel}).
          </p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`${seasonName} – NA`} splits={splits} />

        <RegionSeasonEndSections
          region="na"
          endLabel={endLabel}
          localTimeLabel={localTimeLabel}
          seasonName={seasonName}
          faqItems={faqItems}
        />

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
