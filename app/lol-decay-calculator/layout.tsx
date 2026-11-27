import type { Metadata } from 'next';

const canonical = 'https://endofseasontracker.com/lol-decay-calculator';

export const metadata: Metadata = {
  title: 'LoL Decay Calculator – Ranked LP & Banked Days Tracker',
  description:
    'Free League of Legends decay calculator for Solo/Duo and Flex. Check banked days, LP decay risk, and your last ranked game for Diamond, Master, Grandmaster, and Challenger.',
  keywords: [
    'lol decay calculator',
    'decay calculator lol',
    'league of legends decay calculator',
    'ranked decay calculator',
    'lol banked days',
    'diamond decay',
    'master decay',
    'lp decay lol',
  ],
  openGraph: {
    title: 'LoL Decay Calculator – Ranked LP Decay Tracker',
    description:
      'Calculate your ranked decay risk, banked days remaining, and LP loss rate for Diamond+ accounts.',
    type: 'website',
    url: canonical,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoL Decay Calculator – Ranked LP Decay Tracker',
    description:
      'Free LoL decay calculator for Diamond, Master, Grandmaster, and Challenger players.',
  },
  alternates: {
    canonical,
  },
};

export default function LolDecayCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
