import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import SplitLanding from '@/app/components/SplitLanding';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-end',
  title: 'LoL Split End Countdown – Ranked Split Timer',
  description: 'Live countdown for the current League of Legends ranked split end date. Switch between splits and see when each split ends.',
  keywords: [
    'LoL split end',
    'when does LoL split end',
    'LoL split timer',
    'League split countdown',
    'LoL split reset time',
  ],
});

export default async function LolSplitEndPage() {
  return <SplitLanding season={await getSeasonData()} now={new Date().getTime()} />;
}
