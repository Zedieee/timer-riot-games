import type { Metadata } from 'next';
import RankedSeasonCountdown from '../components/RankedSeasonCountdown';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import RegionSeasonEndSections from '../components/RegionSeasonEndSections';
import { getSeasonData } from '../api/lib/getSeasonData';
import {
  buildRegionFaqItems,
  buildRankedLandingMetadata,
  describeRankedSeason,
} from '@/lib/seo/season-landing';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildRankedLandingMetadata({
    path: '/lol-season-end-lan',
    season: describeRankedSeason(await getSeasonData(), new Date(), 'LAN', 'en-US'),
    region: 'LAN',
    keywords: [
      'lol season end lan',
      'when does lol season end lan',
      'league of legends season end latin america',
      'lol ranked reset lan',
      'lan season end countdown',
    ],
  });
}

export default async function LolSeasonEndLanPage() {
  const season = await getSeasonData();
  const description = describeRankedSeason(season, new Date(), 'LAN', 'en-US');
  const faqItems = buildRegionFaqItems({ region: 'LAN', season: description });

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
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">
            When does the LoL season end in LAN?
          </h1>
          <p className="text-site-muted max-w-xl text-sm md:text-base leading-relaxed">
            {description.summary}
          </p>
        </section>

        <RankedSeasonCountdown season={season} fixedRegion="LAN" initialNow={new Date().getTime()} />
        </div>

        <RegionSeasonEndSections
          region="lan"
          endLabel={description.endLabel}
          localTimeLabel={description.cutoffLabel}
          seasonName={season.seasonName}
          faqItems={faqItems}
        />

      </main>
    </div>
  );
}
