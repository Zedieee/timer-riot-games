import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CutoffTracker from '@/app/components/CutoffTracker';
import type { FaqItem } from '@/lib/seo/faq-json-ld';
import { pageMetadata } from '@/lib/seo/site';
import {
  REGION_LABELS,
  TIER_LABELS,
  parseRegionSlug,
  parseTierSlug,
  regionSlug,
} from '@/lib/cutoff/config';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import type { RiotRegion } from '@/lib/decay/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BASE_PATH = '/tft-lp-cutoff';

type RouteParams = { region: string; tier: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { region: regionParam, tier: tierParam } = await params;
  const region = parseRegionSlug(regionParam);
  const tier = parseTierSlug(tierParam);

  if (!region || !tier) {
    return { title: 'TFT LP Cutoff Not Found' };
  }

  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];

  return pageMetadata({
    title: `TFT ${tierLabel} LP Cutoff in ${region} (${regionLabel}) – Live Tracker`,
    description: `How much LP you need for TFT ${tierLabel} on ${region} (${regionLabel}). Live Teamfight Tactics ranked cutoff, updated every 30 minutes, with a 30-day trend.`,
    path: `${BASE_PATH}/${regionSlug(region)}/${tier}`,
    keywords: [
      `tft ${tierLabel.toLowerCase()} cutoff ${region}`,
      `tft ${tierLabel.toLowerCase()} lp ${region}`,
      `how much lp for tft ${tierLabel.toLowerCase()}`,
      'tft challenger cutoff',
      'tft grandmaster lp',
    ],
  });
}

function buildFaq(
  region: RiotRegion,
  tier: ApexTier,
  targetLp: number | null
): FaqItem[] {
  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];
  const targetText = targetLp !== null
    ? `${targetLp} LP would beat the latest estimated cutoff.`
    : 'The target will appear after the next cutoff update.';

  return [
    {
      question: `How much LP do you need for TFT ${tierLabel} on ${region}?`,
      answer: `${targetText} Promotion to TFT ${tierLabel} in ${regionLabel} also depends on the ladder update and Riot’s eligibility rules.`,
    },
    {
      question: `How is the TFT ${tierLabel} cutoff calculated?`,
      answer: `We estimate the TFT ${tierLabel} cutoff by sorting the ranked Challenger, Grandmaster and Master entries by LP and using the number of occupied spots reported by Riot. The target to beat the estimated cutoff is one LP higher. We refresh it every 30 minutes.`,
    },
    {
      question: `Is the TFT ${tierLabel} cutoff the same as League of Legends?`,
      answer: `No. Teamfight Tactics and League of Legends use separate ladders, so the LP to reach ${tierLabel} on ${region} is different in each game. This page tracks TFT ranked only.`,
    },
  ];
}

export default async function TftLpCutoffPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { region: regionParam, tier: tierParam } = await params;
  const region = parseRegionSlug(regionParam);
  const tier = parseTierSlug(tierParam);

  if (!region || !tier) {
    notFound();
  }

  const history = await getCutoffSnapshots(region, tier, 30, TFT_RANKED_QUEUE_TYPE);
  return <CutoffTracker game="tft" region={region} tier={tier} history={history} buildFaq={buildFaq} />;
}
