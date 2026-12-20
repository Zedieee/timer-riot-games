import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import SplitLanding from '@/app/components/SplitLanding';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-1-end',
  title: 'LoL Split 1 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 1 with the split deadline and ranked rewards guidance.',
  keywords: ['LoL Split 1 end', 'when does split 1 end', 'split 1 timer', 'League split 1 countdown'],
});

export default async function LolSplitOneEndPage() {
  return <SplitLanding season={await getSeasonData()} splitNumber={1} now={new Date().getTime()} />;
}
