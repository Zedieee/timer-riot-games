import type { Metadata } from 'next';

const canonical = 'https://endofseasontracker.com/tft-decay-calculator';

export const metadata: Metadata = {
  title: 'TFT Decay Calculator – Ranked LP & Banked Games Tracker',
  description:
    'Free Teamfight Tactics decay calculator. Check banked games, LP decay risk, and your last TFT ranked match for Master, Grandmaster, and Challenger.',
  keywords: [
    'tft decay calculator',
    'teamfight tactics decay',
    'tft lp decay',
    'tft ranked decay',
    'master decay tft',
    'tft banked games',
  ],
  openGraph: {
    title: 'TFT Decay Calculator – Ranked LP Decay Tracker',
    description:
      'Calculate TFT ranked decay risk, banked games remaining, and LP loss rate for Master+.',
    type: 'website',
    url: canonical,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TFT Decay Calculator – Ranked LP Decay Tracker',
    description:
      'Free TFT decay calculator for Master, Grandmaster, and Challenger players.',
  },
  alternates: {
    canonical,
  },
};

export default function TftDecayCalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}