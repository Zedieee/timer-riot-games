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
  const endLabel = formatSeasonEndLabel(endDate, 'en-US');
  const year = getSeasonYear(endDate);

  return buildSeasonEndMetadata({
    path: '/lol-season-end-lan',
    title: `When Does LoL Season End in LAN? Live Countdown (${year}) – ${endLabel}`,
    description: `Latin America North LoL season end countdown to ${endLabel}. Exact LAN ranked reset time, split selector, and reward checklist.`,
    keywords: [
      'lol season end lan',
      'when does lol season end lan',
      'league of legends season end latin america',
      'lol ranked reset lan',
      'lan season end countdown',
    ],
    ogTitle: `LoL Season End LAN – Live Countdown (${year})`,
  });
}

export default async function LolSeasonEndLanPage() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate, 'en-US');
  const localTimeLabel = formatSeasonEndTime(endDate, 'America/Mexico_City');
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const faqItems = buildRegionFaqItems({
    region: 'lan',
    endLabel,
    localTimeLabel,
    seasonName,
  });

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#EDE8DC] tracking-tight mb-3">
            When does the LoL season end in LAN?
          </h1>
          <p className="text-[#9C978E] max-w-xl text-sm md:text-base leading-relaxed">
            Latin America North servers use the same global season end date:{' '}
            <strong className="text-[#EDE8DC] font-semibold">{endLabel}</strong>. The timer below
            shows the exact LAN cutoff ({localTimeLabel}).
          </p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={`${seasonName} – LAN`} splits={splits} />
        </div>

        <RegionSeasonEndSections
          region="lan"
          endLabel={endLabel}
          localTimeLabel={localTimeLabel}
          seasonName={seasonName}
          faqItems={faqItems}
        />

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
