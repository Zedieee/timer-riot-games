import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import SplitLanding from '@/app/components/SplitLanding';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/lol-split-3-end',
  title: 'LoL Split 3 End Countdown – Exact Date & Timer',
  description: 'Live countdown to the end of League of Legends Split 3. Track the final split deadline of the ranked year.',
  keywords: ['LoL Split 3 end', 'when does split 3 end', 'split 3 timer', 'League split 3 countdown'],
});

export default async function LolSplitThreeEndPage() {
  return <SplitLanding season={await getSeasonData()} splitNumber={3} now={new Date().getTime()} />;
}
