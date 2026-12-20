import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import SplitLanding from '@/app/components/SplitLanding';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-2-end',
  title: 'LoL Split 2 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 2. See the split deadline and ranked rewards guidance.',
  keywords: ['LoL Split 2 end', 'when does split 2 end', 'split 2 timer', 'League split 2 countdown'],
});

export default async function LolSplitTwoEndPage() {
  return <SplitLanding season={await getSeasonData()} splitNumber={2} now={new Date().getTime()} />;
}
