import type { Metadata } from 'next';
import { shareImage } from '@/lib/seo/site';

const canonical = 'https://endofseasontracker.com/tft-decay-calculator';
const title = 'TFT Decay Calculator – Ranked LP & Banked Games Tracker';
const image = shareImage(title);

export const metadata: Metadata = {
  title,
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
    images: [{ url: image, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TFT Decay Calculator – Ranked LP Decay Tracker',
    description:
      'Free TFT decay calculator for Master, Grandmaster, and Challenger players.',
    images: [image],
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