import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import RegionSeasonEndSections from '@/app/components/RegionSeasonEndSections';
import { buildRankedLandingMetadata, describeRankedSeason } from '@/lib/seo/season-landing';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildRankedLandingMetadata({
    path: '/lol-season-end-euw',
    season: describeRankedSeason(await getSeasonData(), new Date(), 'EUW', 'en-GB'),
    region: 'EUW',
    keywords: [
      'lol season end euw',
      'when does lol season end euw',
      'league of legends season end europe west',
      'lol ranked reset euw',
      'euw season end countdown',
    ],
  });
}

export default async function LolSeasonEndEuwPage() {
  return <RegionSeasonEndSections season={await getSeasonData()} region="EUW" now={new Date().getTime()} />;
}
