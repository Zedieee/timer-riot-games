import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import RegionSeasonEndSections from '@/app/components/RegionSeasonEndSections';
import { buildRankedLandingMetadata, describeRankedSeason } from '@/lib/seo/season-landing';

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
  return <RegionSeasonEndSections season={await getSeasonData()} region="NA" now={new Date().getTime()} />;
}
