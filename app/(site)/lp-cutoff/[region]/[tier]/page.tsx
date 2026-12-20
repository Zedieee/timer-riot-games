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
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import type { RiotRegion } from '@/lib/decay/types';

// Always read the latest Supabase snapshots on each request (no ISR stale window).
// The cron writes every 30 minutes; caching here previously masked fresh inserts.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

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
    return { title: 'LP Cutoff Not Found' };
  }

  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];

  return pageMetadata({
    title: `${tierLabel} LP Cutoff in ${region} (${regionLabel}) – Live Tracker`,
    description: `How much LP you need to reach ${tierLabel} on ${region} (${regionLabel}) right now. Live cutoff from the Riot ranked ladder, updated every 30 minutes, with a 30-day trend chart.`,
    path: `/lp-cutoff/${regionSlug(region)}/${tier}`,
    keywords: [
      `${region} ${tierLabel} cutoff`,
      `${tierLabel} LP ${region}`,
      `how much LP for ${tierLabel} ${region}`,
      'lol challenger cutoff',
      'grandmaster lp cutoff',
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
      question: `How much LP do you need for ${tierLabel} on ${region}?`,
      answer: `${targetText} Promotion to ${tierLabel} in ${regionLabel} also depends on the ladder update and Riot’s eligibility rules.`,
    },
    {
      question: `How is the ${tierLabel} cutoff calculated?`,
      answer: `${tierLabel} is capped by slots. We rank Challenger, Grandmaster and Master by LP, see which decayed players fall out and which players below them take those spots, then use the LP of the last player who keeps a spot as the cutoff. The target to beat it is one LP higher. We refresh it every 30 minutes.`,
    },
    {
      question: `Does the ${tierLabel} LP cutoff change during the day?`,
      answer: `Yes. As players win and lose ranked games the cutoff rises and falls. The 30-day chart on this page shows the trend so you can plan your climb.`,
    },
  ];
}

export default async function LpCutoffPage({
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

  const history = await getCutoffSnapshots(region, tier, 30);
  return <CutoffTracker game="lol" region={region} tier={tier} history={history} buildFaq={buildFaq} />;
}
