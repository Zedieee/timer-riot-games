import type { Metadata } from 'next';
import RankedSeasonCountdown from '@/app/components/RankedSeasonCountdown';
import SideRailAds from '@/app/components/SideRailAds';
import RegionSeasonEndSections from '@/app/components/RegionSeasonEndSections';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import {
  buildRegionFaqItems,
  buildRankedLandingMetadata,
  describeRankedSeason,
} from '@/lib/seo/season-landing';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildRankedLandingMetadata({
    path: '/lol-season-end-na',
    season: describeRankedSeason(await getSeasonData(), new Date(), 'NA', 'en-US'),
    region: 'NA',
    keywords: [
      'lol season end na',
      'when does lol season end na',
      'league of legends season end north america',
      'lol ranked reset na',
      'na season end countdown',
    ],
  });
}

export default async function LolSeasonEndNaPage() {
  const season = await getSeasonData();
  const description = describeRankedSeason(season, new Date(), 'NA', 'en-US');
  const faqItems = buildRegionFaqItems({ region: 'NA', season: description });

  return (
    <div className="flex-1 bg-site-canvas flex flex-col">

      <SideRailAds />

      <main className="max-w-[1200px] mx-auto px-8 py-16 flex-1" role="main">
        <div className="mb-16 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"><section className="text-left">
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">
            When does the LoL season end in NA?
          </h1>
          <p className="text-site-muted max-w-xl text-sm md:text-base leading-relaxed">
            {description.summary}
          </p>
        </section>

        <RankedSeasonCountdown season={season} fixedRegion="NA" initialNow={new Date().getTime()} />
        </div>

        <RegionSeasonEndSections
          region="na"
          endLabel={description.endLabel}
          localTimeLabel={description.cutoffLabel}
          seasonName={season.seasonName}
          faqItems={faqItems}
        />

      </main>
    </div>
  );
}
