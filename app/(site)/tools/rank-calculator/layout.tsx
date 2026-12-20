import type { Metadata } from 'next';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import { pageMetadata } from '@/lib/seo/site';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seasonName } = await getSeasonData();
  const title = `LoL Rank Calculator - How Many Games to Climb? | ${seasonName}`;
  const description = `Calculate exactly how many games you need to reach your target rank in League of Legends. Free rank climb calculator with winrate analysis and time estimates for ${seasonName}.`;

  return pageMetadata({
    title,
    description,
    path: '/tools/rank-calculator',
    keywords: [
      'lol rank calculator',
      'league of legends rank calculator',
      'how many games to diamond',
      'lol climb calculator',
      'ranked games calculator',
      'lol lp calculator',
      'league rank calculator',
      'how to reach platinum',
      `${seasonName} calculator`,
      'ranked calculator lol',
    ],
  });
}

export default function RankCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
