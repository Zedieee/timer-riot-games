import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LoL Rank Calculator - How Many Games to Climb? | Season 2025',
  description: 'Calculate exactly how many games you need to reach your target rank in League of Legends. Free rank climb calculator with winrate analysis and time estimates for Season 2025.',
  keywords: [
    'lol rank calculator',
    'league of legends rank calculator',
    'how many games to diamond',
    'lol climb calculator',
    'ranked games calculator',
    'lol lp calculator',
    'league rank calculator',
    'how to reach platinum',
    'lol season 2025 calculator',
    'ranked calculator lol',
  ],
  openGraph: {
    title: 'LoL Rank Calculator - Calculate Games Needed to Climb',
    description: 'Free calculator to determine how many games you need to reach your target rank in League of Legends Season 2025.',
    type: 'website',
    url: 'https://endofseasontracker.com/tools/rank-calculator',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoL Rank Calculator - How Many Games to Climb?',
    description: 'Calculate how many games you need to reach your target rank in League of Legends.',
  },
  alternates: {
    canonical: 'https://endofseasontracker.com/tools/rank-calculator',
  },
};

export default function RankCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
