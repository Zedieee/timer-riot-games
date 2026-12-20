import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import RegionSeasonEndSections from '@/app/components/RegionSeasonEndSections';
import { buildRankedLandingMetadata, describeRankedSeason } from '@/lib/seo/season-landing';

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
  return <RegionSeasonEndSections season={await getSeasonData()} region="LAN" now={new Date().getTime()} />;
}
