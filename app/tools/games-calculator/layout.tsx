import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LoL Games Calculator - Quick Rank Climb Estimator | Season 2025',
  description: 'Quick calculator to estimate games needed between any two ranks in League of Legends. Simple rank climb tool for Season 2025 with time estimates.',
  keywords: [
    'lol games calculator',
    'league games to rank up',
    'how many games to gold',
    'lol games needed',
    'ranked games estimator',
    'lol quick calculator',
    'games to platinum',
    'league climb estimator',
    'lol season 2025 games',
    'rank up calculator',
  ],
  openGraph: {
    title: 'LoL Games Calculator - Quick Rank Estimator',
    description: 'Quick and simple calculator to estimate games needed to climb ranks in League of Legends Season 2025.',
    type: 'website',
    url: 'https://endofseasontracker.com/tools/games-calculator',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoL Games Calculator - Quick Rank Estimator',
    description: 'Estimate how many games you need to climb ranks in League of Legends.',
  },
  alternates: {
    canonical: 'https://endofseasontracker.com/tools/games-calculator',
  },
};

export default function GamesCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
